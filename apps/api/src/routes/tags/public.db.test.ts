import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Database-backed test: public tag responses never carry the owner's uid.
// Runs against a throwaway Postgres named by TEST_DATABASE_URL and is skipped
// when it is unset. It truncates the tables it uses, so never point this at
// real data.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const describeDb = TEST_DATABASE_URL ? describe : describe.skip;

if (TEST_DATABASE_URL) {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.STRIPE_SECRET_KEY ??= 'offline_fixture';
}

vi.mock('../../firebaseAdmin.js', () => ({
  admin: { auth: () => ({ verifyIdToken: async () => { throw new Error('not in tests'); } }) },
}));

type Modules = {
  db: typeof import('../../drizzleClient.js')['db'];
  pool: typeof import('../../drizzleClient.js')['pool'];
  schema: typeof import('../../db/schema.js');
  orm: typeof import('drizzle-orm');
  app: typeof import('../../app.js')['app'];
};

let m: Modules;
const OWNER = 'owner-uid-secret';
const TOKEN = 'a'.repeat(32);

describeDb('public tag routes (database)', () => {
  beforeAll(async () => {
    const client = await import('../../drizzleClient.js');
    const { migrate } = await import('drizzle-orm/node-postgres/migrator');
    await migrate(client.db, { migrationsFolder: 'drizzle' });
    m = {
      db: client.db,
      pool: client.pool,
      schema: await import('../../db/schema.js'),
      orm: await import('drizzle-orm'),
      app: (await import('../../app.js')).app,
    };
  });

  afterAll(async () => {
    await m?.pool.end();
  });

  beforeEach(async () => {
    const { sql } = m.orm;
    await m.db.execute(sql`TRUNCATE users, mead_batches, tag_sets, tags RESTART IDENTITY CASCADE`);
    await m.db.insert(m.schema.users).values({ id: OWNER, email: 'owner@example.com' });
    const [batch] = await m.db.insert(m.schema.meadBatches)
      .values({ userId: OWNER, name: 'Traditional', gallons: 1, startDate: new Date(), isPublic: true })
      .returning({ id: m.schema.meadBatches.id });
    await m.db.insert(m.schema.tags).values({ userId: OWNER, token: TOKEN, assignedBatchId: batch.id });
  });

  it('leaves the owner uid out of the tag page and the review response', async () => {
    const page = await m.app.request(`/api/tags/${TOKEN}`);
    expect(page.status).toBe(200);
    expect(await page.text()).not.toContain(OWNER);

    const review = await m.app.request(`/api/tags/${TOKEN}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewText: 'Lovely' }),
    });
    expect(review.status).toBe(200);
    const body = await review.text();
    expect(body).toContain('Lovely');
    expect(body).not.toContain(OWNER);
  });

  it('stores only the winning review when two requests arrive together', async () => {
    const submit = (reviewText: string) => m.app.request(`/api/tags/${TOKEN}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewText }),
    });
    const texts = ['First review', 'Second review'];
    const responses = await Promise.all(texts.map(submit));
    expect(responses.map(r => r.status).sort()).toEqual([200, 400]);
    const saved = await m.db.query.tags.findFirst();
    expect(saved?.reviewText).toBe(texts[responses.findIndex(r => r.status === 200)]);
  });
});
