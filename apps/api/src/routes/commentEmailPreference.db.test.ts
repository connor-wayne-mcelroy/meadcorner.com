import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Database-backed tests for the comment-email preference: PATCH /api/users/me
// accepts emailCommentsEnabled, and posting a comment only emails the batch
// owner while it is on. They run against a throwaway Postgres named by
// TEST_DATABASE_URL and are skipped when it is unset. See
// services/hydrometers/hydrometers.db.test.ts for local setup. Every test
// truncates the tables it uses, so never point this at real data.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const describeDb = TEST_DATABASE_URL ? describe : describe.skip;

if (TEST_DATABASE_URL) {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.STRIPE_SECRET_KEY ??= 'offline_fixture';
}

// The bearer token is the caller's uid. Users are created before each request,
// so withAuth never falls through to getUser.
vi.mock('../firebaseAdmin.js', () => ({
  admin: {
    auth: () => ({
      verifyIdToken: async (token: string) => ({ uid: token, email: `${token}@example.com`, email_verified: true }),
    }),
  },
}));

const { sendCommentNotification } = vi.hoisted(() => ({
  sendCommentNotification: vi.fn(async (_args: { to: string }) => {}),
}));
vi.mock('../services/email.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services/email.js')>()),
  sendCommentNotification,
}));

type Modules = {
  db: typeof import('../drizzleClient.js')['db'];
  pool: typeof import('../drizzleClient.js')['pool'];
  schema: typeof import('../db/schema.js');
  orm: typeof import('drizzle-orm');
  app: typeof import('../app.js')['app'];
};

let m: Modules;

describeDb('comment email preference (database)', () => {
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
    sendCommentNotification.mockClear();
    const { sql } = m.orm;
    await m.db.execute(sql`TRUNCATE users, mead_batches, batch_comments RESTART IDENTITY CASCADE`);
  });

  // --- helpers ---

  async function createUser(id: string) {
    await m.db.insert(m.schema.users).values({ id, email: `${id}@example.com`, username: id });
    return id;
  }

  async function createPublicBatch(userId: string) {
    const [batch] = await m.db.insert(m.schema.meadBatches)
      .values({ userId, name: 'Traditional', gallons: 1, startDate: new Date(), isPublic: true })
      .returning({ id: m.schema.meadBatches.id });
    return batch.id;
  }

  function call(uid: string, method: string, path: string, body?: unknown) {
    return m.app.request(path, {
      method,
      headers: { Authorization: `Bearer ${uid}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  // --- tests ---

  it('defaults to on and is returned by GET /me', async () => {
    await createUser('owner');
    const res = await call('owner', 'GET', '/api/users/me');
    expect(res.status).toBe(200);
    expect((await res.json()).emailCommentsEnabled).toBe(true);
  });

  it('PATCH /me turns comment emails off and back on without touching like emails', async () => {
    await createUser('owner');

    const off = await call('owner', 'PATCH', '/api/users/me', { emailCommentsEnabled: false });
    expect(off.status).toBe(200);
    const offBody = await off.json();
    expect(offBody.emailCommentsEnabled).toBe(false);
    expect(offBody.emailLikesEnabled).toBe(true);

    const on = await call('owner', 'PATCH', '/api/users/me', { emailCommentsEnabled: true });
    expect((await on.json()).emailCommentsEnabled).toBe(true);
  });

  it('PATCH /me rejects a non-boolean value', async () => {
    await createUser('owner');
    const res = await call('owner', 'PATCH', '/api/users/me', { emailCommentsEnabled: 'no' });
    expect(res.status).toBe(400);
  });

  it('emails the owner about a comment while the preference is on', async () => {
    await createUser('owner');
    await createUser('commenter');
    const batchId = await createPublicBatch('owner');

    const res = await call('commenter', 'POST', `/api/batches/${batchId}/comments`, { content: 'Looks great' });
    expect(res.status).toBe(201);
    expect(sendCommentNotification).toHaveBeenCalledTimes(1);
    expect(sendCommentNotification).toHaveBeenCalledWith(expect.objectContaining({ to: 'owner@example.com' }));
  });

  it('does not email the owner once the preference is off', async () => {
    await createUser('owner');
    await createUser('commenter');
    const batchId = await createPublicBatch('owner');
    await call('owner', 'PATCH', '/api/users/me', { emailCommentsEnabled: false });

    const res = await call('commenter', 'POST', `/api/batches/${batchId}/comments`, { content: 'Looks great' });
    expect(res.status).toBe(201);
    expect(sendCommentNotification).not.toHaveBeenCalled();
  });
});
