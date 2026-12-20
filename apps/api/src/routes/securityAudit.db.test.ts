import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Regression tests for the 2026-12-15 security audit.
// They run against a throwaway Postgres named by TEST_DATABASE_URL and are skipped when
// it is unset. Every test truncates the tables it uses, so never point this at real data.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const describeDb = TEST_DATABASE_URL ? describe : describe.skip;

if (TEST_DATABASE_URL) {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.STRIPE_SECRET_KEY ??= 'offline_fixture';
  process.env.FIREBASE_STORAGE_BUCKET = 'test-bucket.firebasestorage.app';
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

const { sendLikeNotification } = vi.hoisted(() => ({
  sendLikeNotification: vi.fn(async (_args: { to: string }) => {}),
}));
vi.mock('../services/email.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services/email.js')>()),
  sendLikeNotification,
}));

type Modules = {
  db: typeof import('../drizzleClient.js')['db'];
  pool: typeof import('../drizzleClient.js')['pool'];
  schema: typeof import('../db/schema.js');
  orm: typeof import('drizzle-orm');
  app: typeof import('../app.js')['app'];
};

let m: Modules;

describeDb('security audit regressions (database)', () => {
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
    sendLikeNotification.mockClear();
    const { sql } = m.orm;
    await m.db.execute(sql`TRUNCATE users, mead_batches, tasting_notes, batch_likes, batch_photos RESTART IDENTITY CASCADE`);
  });

  async function createUser(id: string) {
    await m.db.insert(m.schema.users).values({ id, email: `${id}@example.com`, username: id });
    return id;
  }

  async function createBatch(userId: string, extra: Partial<typeof m.schema.meadBatches.$inferInsert> = {}) {
    const [batch] = await m.db.insert(m.schema.meadBatches)
      .values({ userId, name: 'Traditional', gallons: 1, startDate: new Date(), isPublic: true, ...extra })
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

  it('keeps a tasting note planted by another user off the public page and out of their control', async () => {
    const owner = await createUser('owner');
    const planter = await createUser('planter');
    const batchId = await createBatch(owner);
    // As the pre-PR #46 bug left them: a note by someone else on the owner's batch.
    const [planted] = await m.db.insert(m.schema.tastingNotes)
      .values({ batchId, userId: planter, date: new Date(), rating: 1, notes: 'PLANTED TEXT' })
      .returning();

    const publicPage = await m.app.request(`/api/public/batches/${batchId}`);
    expect(publicPage.status).toBe(200);
    expect(JSON.stringify(await publicPage.json())).not.toContain('PLANTED TEXT');

    const edit = await call(planter, 'PUT', `/api/batches/${batchId}/tasting-notes/${planted.id}`, { notes: 'changed' });
    expect(edit.status).toBe(404);

    // Inert for the owner too: out of their list (and their AI app's context).
    const list = await call(owner, 'GET', `/api/batches/${batchId}/tasting-notes`);
    expect((await list.json()) as unknown[]).toHaveLength(0);
    const exported = await call(owner, 'GET', `/api/batches/${batchId}/export.csv`);
    expect(await exported.text()).not.toContain('PLANTED TEXT');
    const insights = await call(planter, 'GET', '/api/insights/tasting-feedback');
    expect(await insights.text()).not.toContain('Traditional');
  });

  it('sends one like email however often a liker unlikes and likes again', async () => {
    const owner = await createUser('owner');
    const liker = await createUser('liker');
    const batchId = await createBatch(owner);

    for (let i = 0; i < 3; i++) {
      expect((await call(liker, 'POST', `/api/batches/${batchId}/like`)).status).toBe(200);
      expect((await call(liker, 'DELETE', `/api/batches/${batchId}/like`)).status).toBe(200);
    }

    expect(sendLikeNotification).toHaveBeenCalledTimes(1);
  });

  it('accepts only an avatar from the caller\'s own uploads', async () => {
    await createUser('alice');
    const foreign = 'https://firebasestorage.googleapis.com/v0/b/attacker.appspot.com/o/x.png?alt=media';
    const own = 'https://firebasestorage.googleapis.com/v0/b/test-bucket.firebasestorage.app/o/user_uploads%2Falice%2Favatar.jpg?alt=media';

    expect((await call('alice', 'PATCH', '/api/users/me', { avatarUrl: foreign })).status).toBe(400);
    expect((await call('alice', 'PATCH', '/api/users/me', { avatarUrl: own })).status).toBe(200);
  });

  it('keeps an existing avatar from elsewhere valid on unrelated saves', async () => {
    await createUser('bob');
    const old = 'https://firebasestorage.googleapis.com/v0/b/old-bucket/o/x.png?alt=media';
    await m.db.update(m.schema.users).set({ avatarUrl: old }).where(m.orm.eq(m.schema.users.id, 'bob'));

    expect((await call('bob', 'PATCH', '/api/users/me', { avatarUrl: old, bio: 'hi' })).status).toBe(200);
  });

  it('refuses reserved usernames, look-alikes included, and says so up front', async () => {
    await createUser('mallory');
    for (const name of ['meadcorner', 'mead_corner_help', 'support_team', 'admin1']) {
      expect((await call('mallory', 'PATCH', '/api/users/me', { username: name })).status).toBe(409);
      const check = await call('mallory', 'GET', `/api/users/me/username-available?username=${name}`);
      expect(await check.json()).toEqual({ available: false });
    }
  });

  it('leaves owner uids out of the community feed', async () => {
    const owner = await createUser('owner');
    const batchId = await createBatch(owner, { showInCommunity: true });
    await m.db.insert(m.schema.batchPhotos).values({ batchId, userId: owner, url: 'https://example.com/p.jpg', date: new Date() });

    const res = await call(owner, 'GET', '/api/batches/community');
    const feed = (await res.json()) as Array<Record<string, unknown>>;
    expect(feed).toHaveLength(1);
    expect(feed[0]).not.toHaveProperty('userId');
  });
});
