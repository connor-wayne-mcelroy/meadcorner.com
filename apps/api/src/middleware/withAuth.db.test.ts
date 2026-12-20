import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Database-backed check that a new user's concurrent first requests don't
// race on creating their users row. Skipped unless TEST_DATABASE_URL names a
// throwaway Postgres (see services/hydrometers/hydrometers.db.test.ts for
// setup). Runs migrations and writes to users and units, so never point it
// at real data.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const describeDb = TEST_DATABASE_URL ? describe : describe.skip;

if (TEST_DATABASE_URL) {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.STRIPE_SECRET_KEY ??= 'offline_fixture';
}

const UID = 'race-test-user';
const CONCURRENT = 5;

// withAuth calls getUser only after its lookup found no users row. Holding
// every call until all of them have arrived means every request has missed the
// row before any of them inserts it, which is the race this test is about.
let arrived = 0;
let releaseAll: () => void = () => {};
let allArrived = new Promise<void>((resolve) => { releaseAll = resolve; });
function resetBarrier() {
  arrived = 0;
  allArrived = new Promise<void>((resolve) => { releaseAll = resolve; });
}

vi.mock('../firebaseAdmin.js', () => ({
  admin: {
    auth: () => ({
      verifyIdToken: async () => ({ uid: UID, email: 'race@example.test', email_verified: true }),
      getUser: async () => {
        arrived += 1;
        if (arrived === CONCURRENT) releaseAll();
        await allArrived;
        return { uid: UID, email: 'race@example.test' };
      },
    }),
  },
}));

describeDb('withAuth user provisioning', () => {
  let db: typeof import('../drizzleClient.js')['db'];
  let pool: typeof import('../drizzleClient.js')['pool'];
  let schema: typeof import('../db/schema.js');
  let orm: typeof import('drizzle-orm');
  let app: typeof import('../app.js')['app'];

  beforeAll(async () => {
    ({ db, pool } = await import('../drizzleClient.js'));
    const { migrate } = await import('drizzle-orm/node-postgres/migrator');
    await migrate(db, { migrationsFolder: 'drizzle' });
    schema = await import('../db/schema.js');
    orm = await import('drizzle-orm');
    ({ app } = await import('../app.js'));

    // withAuth gives new users the gallons unit, and migrations don't seed
    // reference data.
    await db
      .insert(schema.units)
      .values({ name: 'Gallons', abbreviation: 'gal', key: 'gallons' })
      .onConflictDoNothing();
  });

  beforeEach(async () => {
    resetBarrier();
    await db.delete(schema.users).where(orm.eq(schema.users.id, UID));
  });

  afterAll(async () => {
    await db.delete(schema.users).where(orm.eq(schema.users.id, UID));
    await pool.end();
  });

  it('creates the user once when first requests arrive together', async () => {
    const headers = { Authorization: 'Bearer test-token' };
    const responses = await Promise.all(
      Array.from({ length: CONCURRENT }, () => app.request('/api/units/1', { headers })),
    );

    for (const res of responses) {
      expect(res.status).not.toBe(401);
    }
    expect(arrived).toBe(CONCURRENT);
    const rows = await db.select().from(schema.users).where(orm.eq(schema.users.id, UID));
    expect(rows).toHaveLength(1);
  });
});
