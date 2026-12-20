import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

// Database-backed test for the batch list's fermentation status loader. Runs
// against a throwaway Postgres named by TEST_DATABASE_URL and is skipped when
// it is unset — see hydrometers.db.test.ts for the local setup. Truncates the
// tables it uses, so never point this at real data.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const describeDb = TEST_DATABASE_URL ? describe : describe.skip;

if (TEST_DATABASE_URL) {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
}

type Modules = {
  db: typeof import('../drizzleClient.js')['db'];
  pool: typeof import('../drizzleClient.js')['pool'];
  schema: typeof import('../db/schema.js');
  orm: typeof import('drizzle-orm');
  loader: typeof import('./fermentationStatus.js');
};

let m: Modules;

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

describeDb('loadFermentationStatuses (database)', () => {
  beforeAll(async () => {
    const client = await import('../drizzleClient.js');
    const { migrate } = await import('drizzle-orm/node-postgres/migrator');
    await migrate(client.db, { migrationsFolder: 'drizzle' });
    m = {
      db: client.db,
      pool: client.pool,
      schema: await import('../db/schema.js'),
      orm: await import('drizzle-orm'),
      loader: await import('./fermentationStatus.js'),
    };
  });

  afterAll(async () => {
    await m?.pool.end();
  });

  beforeEach(async () => {
    const { sql } = m.orm;
    await m.db.execute(sql`TRUNCATE users, mead_batches RESTART IDENTITY CASCADE`);
    await m.db.insert(m.schema.users).values({ id: 'user-1', email: 'user-1@example.com' });
  });

  async function createBatch(fermentationCompleted = false) {
    const [batch] = await m.db.insert(m.schema.meadBatches)
      .values({ userId: 'user-1', name: 'Traditional', gallons: 1, startDate: daysAgo(30), fermentationCompleted })
      .returning({
        id: m.schema.meadBatches.id,
        fermentationCompleted: m.schema.meadBatches.fermentationCompleted,
        gallons: m.schema.meadBatches.gallons,
      });
    return batch;
  }

  async function addReading(batchId: number, days: number, specificGravity: number) {
    await m.db.insert(m.schema.fermentationReadings).values({ batchId, date: daysAgo(days), specificGravity });
  }

  it('keeps each batch to its own readings and step feeds', async () => {
    const fermenting = await createBatch();
    await addReading(fermenting.id, 10, 1.1);
    await addReading(fermenting.id, 4, 1.07);
    await addReading(fermenting.id, 1, 1.055);

    const stalled = await createBatch();
    await addReading(stalled.id, 20, 1.1);
    await addReading(stalled.id, 10, 1.04);
    await addReading(stalled.id, 2, 1.04);

    // Fed after its last reading: the feed resets the question.
    const fed = await createBatch();
    await addReading(fed.id, 10, 1.1);
    await addReading(fed.id, 5, 1.05);
    await m.db.insert(m.schema.stepFeeds).values({
      batchId: fed.id, userId: 'user-1', date: daysAgo(1), preFeedingSg: 1.05, postFeedingSg: 1.08,
    });

    const complete = await createBatch(true);
    await addReading(complete.id, 20, 1.1);
    await addReading(complete.id, 2, 1.04);

    const empty = await createBatch();

    const statuses = await m.loader.loadFermentationStatuses([fermenting, stalled, fed, complete, empty]);

    expect(statuses.get(fermenting.id)).toMatchObject({ state: 'fermenting', currentSg: 1.055 });
    expect(statuses.get(fermenting.id)!.dropPerDay).toBeCloseTo(0.005, 6);
    expect(statuses.get(stalled.id)).toMatchObject({ state: 'stalled', daysWithoutDrop: 8 });
    expect(statuses.get(fed.id)).toMatchObject({ state: 'unknown', currentSg: 1.08 });
    expect(statuses.get(complete.id)).toMatchObject({ state: 'complete' });
    expect(statuses.get(empty.id)).toMatchObject({ state: 'unknown', currentSg: null });
  });

  it('weights a step feed by its volume change converted to gallons', async () => {
    // One gallon from 1.170 to 1.050, a liter of must added at 1.060, then
    // held at 1.055: about 13.1%, past tolerance. Read as a whole gallon
    // added, the same entries would come to 8.5% and a stall.
    await m.db.insert(m.schema.units)
      .values({ name: 'Liters', abbreviation: 'L', key: 'liters' })
      .onConflictDoNothing();
    const [liters] = await m.db.select({ id: m.schema.units.id })
      .from(m.schema.units)
      .where(m.orm.eq(m.schema.units.key, 'liters'));

    const batch = await createBatch();
    await addReading(batch.id, 20, 1.17);
    await addReading(batch.id, 12, 1.05);
    await m.db.insert(m.schema.stepFeeds).values({
      batchId: batch.id, userId: 'user-1', date: daysAgo(10), preFeedingSg: 1.05, postFeedingSg: 1.06,
      volumeChange: 1, volumeChangeUnitId: liters.id,
    });
    await addReading(batch.id, 6, 1.055);
    await addReading(batch.id, 1, 1.055);

    const statuses = await m.loader.loadFermentationStatuses([batch]);

    expect(statuses.get(batch.id)).toMatchObject({ state: 'stable', daysWithoutDrop: 5 });
  });

  it('returns an empty map for no batches without querying', async () => {
    expect((await m.loader.loadFermentationStatuses([])).size).toBe(0);
  });
});
