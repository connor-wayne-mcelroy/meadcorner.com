import Stripe from 'stripe';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Runs against a throwaway Postgres named by TEST_DATABASE_URL and is skipped
// when it is unset. Every test truncates the tables it uses, so never point
// this at real data.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const describeDb = TEST_DATABASE_URL ? describe : describe.skip;
const WEBHOOK_SECRET = 'whsec_test_secret';

if (TEST_DATABASE_URL) {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.STRIPE_SECRET_KEY = 'offline_fixture';
  process.env.STRIPE_WEBHOOK_SECRET = WEBHOOK_SECRET;
  process.env.REVENUECAT_API_KEY = 'rc_test_placeholder';
}

// The bearer token is the caller's uid.
vi.mock('../firebaseAdmin.js', () => ({
  admin: {
    auth: () => ({
      verifyIdToken: async (token: string) => ({ uid: token, email: `${token}@example.com`, email_verified: true }),
    }),
  },
}));

type Modules = {
  db: typeof import('../drizzleClient.js')['db'];
  pool: typeof import('../drizzleClient.js')['pool'];
  schema: typeof import('../db/schema.js');
  orm: typeof import('drizzle-orm');
  app: typeof import('../app.js')['app'];
};

let m: Modules;
const stripe = new Stripe('offline_fixture');
const realFetch = globalThis.fetch;

describeDb('purchases (database)', () => {
  beforeAll(async () => {
    const client = await import('../drizzleClient.js');
    const { migrate } = await import('drizzle-orm/node-postgres/migrator');
    await migrate(client.db, { migrationsFolder: 'drizzle' });
    m = {
      db: client.db,
      pool: client.pool,
      schema: await import('../db/schema.js'),
      orm: await import('drizzle-orm'),
      app: (await import('../app.js')).app,
    };
  });

  afterAll(async () => {
    await m?.pool.end();
  });

  beforeEach(async () => {
    const { sql } = m.orm;
    await m.db.execute(sql`TRUNCATE users, tag_sets, tags, stripe_fulfillments, promo_codes, promo_redemptions RESTART IDENTITY CASCADE`);
    for (const id of ['alice', 'bob', 'carol']) {
      await m.db.insert(m.schema.users).values({ id, email: `${id}@example.com` });
    }
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
    vi.restoreAllMocks();
  });

  // --- Stripe ---

  function sendEvent(type: string, object: Record<string, unknown>) {
    const payload = JSON.stringify({ id: `evt_${Math.random()}`, object: 'event', type, data: { object } });
    const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: WEBHOOK_SECRET });
    return m.app.request('/api/stripe/webhook', {
      method: 'POST',
      headers: { 'stripe-signature': signature, 'Content-Type': 'application/json' },
      body: payload,
    });
  }

  async function tagSetCount(userId: string) {
    const { eq } = m.orm;
    return (await m.db.select().from(m.schema.tagSets).where(eq(m.schema.tagSets.userId, userId))).length;
  }

  const paidSession = { id: 'cs_test_1', object: 'checkout.session', payment_status: 'paid', metadata: { userId: 'alice' } };

  it('rejects unsigned, mismatched and expired deliveries without logging request data', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const payload = JSON.stringify({ type: 'checkout.session.completed', data: { object: paidSession }, note: 'private-test-marker' });
    const mismatch = stripe.webhooks.generateTestHeaderString({ payload: '{}', secret: WEBHOOK_SECRET });
    const expired = stripe.webhooks.generateTestHeaderString({ payload, secret: WEBHOOK_SECRET, timestamp: 1000 });
    for (const signature of ['', mismatch, expired]) {
      const res = await m.app.request('/api/stripe/webhook', {
        method: 'POST',
        headers: signature ? { 'stripe-signature': signature } : {},
        body: payload,
      });
      expect(res.status).toBe(400);
      expect(await res.text()).not.toContain('private-test-marker');
    }
    expect(warn).toHaveBeenCalledTimes(2);
    expect(err).not.toHaveBeenCalled();
    for (const args of warn.mock.calls) expect(args).toEqual(['[Stripe] Webhook signature verification failed']);
    expect(await m.db.select().from(m.schema.stripeFulfillments)).toHaveLength(0);
    expect(await tagSetCount('alice')).toBe(0);
  });

  it('keeps purchase IDs out of completion, duplicate and error logs', async () => {
    const info = vi.spyOn(console, 'log').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    await sendEvent('checkout.session.completed', { ...paidSession, metadata: {} });
    await sendEvent('checkout.session.completed', paidSession);
    await sendEvent('checkout.session.completed', paidSession);
    const ref = expect.stringMatching(/^[0-9a-f]{32}$/);
    expect(error).toHaveBeenCalledWith('[Stripe] Missing purchase user metadata', ref);
    expect(info).toHaveBeenCalledWith('[Stripe] Tag pack fulfilled', ref);
    expect(info).toHaveBeenCalledWith('[Stripe] Already fulfilled', ref);
    expect(JSON.stringify([info.mock.calls, error.mock.calls])).not.toContain(paidSession.id);
  });

  it('does not claim a purchase until the payment status is recognized', async () => {
    for (const payment_status of [undefined, 'unknown']) {
      await sendEvent('checkout.session.completed', { ...paidSession, payment_status });
    }
    expect(await tagSetCount('alice')).toBe(0);
    expect(await m.db.select().from(m.schema.stripeFulfillments)).toHaveLength(0);
    await sendEvent('checkout.session.completed', paidSession);
    expect(await tagSetCount('alice')).toBe(1);
  });

  it('fulfills a Checkout purchase once, however often the event arrives', async () => {
    const results = await Promise.all([
      sendEvent('checkout.session.completed', paidSession),
      sendEvent('checkout.session.completed', paidSession),
      sendEvent('checkout.session.completed', paidSession),
    ]);
    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(await sendEvent('checkout.session.completed', paidSession).then((r) => r.status)).toBe(200);

    expect(await tagSetCount('alice')).toBe(1);
    expect(await m.db.select().from(m.schema.tags)).toHaveLength(20);
  });

  it('waits for an unpaid session to finish paying', async () => {
    const unpaid = { ...paidSession, id: 'cs_test_2', payment_status: 'unpaid' };
    expect((await sendEvent('checkout.session.completed', unpaid)).status).toBe(200);
    expect(await tagSetCount('alice')).toBe(0);

    expect((await sendEvent('checkout.session.async_payment_succeeded', { ...unpaid, payment_status: 'paid' })).status).toBe(200);
    expect(await tagSetCount('alice')).toBe(1);
  });

  it('fulfills a session that needed no payment', async () => {
    const free = { ...paidSession, id: 'cs_test_free', payment_status: 'no_payment_required' };
    await sendEvent('checkout.session.completed', free);
    expect(await tagSetCount('alice')).toBe(1);
  });

  it('acknowledges a Checkout PaymentIntent without fulfilling it again', async () => {
    await sendEvent('checkout.session.completed', paidSession);
    const res = await sendEvent('payment_intent.succeeded', { id: 'pi_from_checkout', object: 'payment_intent', metadata: {} });
    expect(res.status).toBe(200);
    expect(await tagSetCount('alice')).toBe(1);
  });

  it('fulfills an in-app PaymentIntent once', async () => {
    const intent = { id: 'pi_direct', object: 'payment_intent', metadata: { userId: 'bob' } };
    await sendEvent('payment_intent.succeeded', intent);
    await sendEvent('payment_intent.succeeded', intent);
    expect(await tagSetCount('bob')).toBe(1);
  });
});
