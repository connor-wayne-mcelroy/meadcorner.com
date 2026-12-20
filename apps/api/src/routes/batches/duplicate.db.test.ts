import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Database-backed tests for POST /batches/:id/duplicate. They run against a
// throwaway Postgres named by TEST_DATABASE_URL and are skipped when it is
// unset. See services/hydrometers/hydrometers.db.test.ts for local setup.
// Every test truncates the tables it uses, so never point this at real data.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const describeDb = TEST_DATABASE_URL ? describe : describe.skip;

if (TEST_DATABASE_URL) {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.STRIPE_SECRET_KEY ??= 'offline_fixture';
}

// The bearer token is the caller's uid. Users are created before each request,
// so withAuth never falls through to getUser.
vi.mock('../../firebaseAdmin.js', () => ({
  admin: {
    auth: () => ({
      verifyIdToken: async (token: string) => ({ uid: token, email: `${token}@example.com`, email_verified: true }),
    }),
  },
}));

type Modules = {
  db: typeof import('../../drizzleClient.js')['db'];
  pool: typeof import('../../drizzleClient.js')['pool'];
  schema: typeof import('../../db/schema.js');
  orm: typeof import('drizzle-orm');
  app: typeof import('../../app.js')['app'];
};

let m: Modules;

describeDb('duplicate batch (database)', () => {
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
    await m.db.execute(sql`TRUNCATE users, mead_batches RESTART IDENTITY CASCADE`);
  });

  // --- helpers ---

  async function createUser(id: string) {
    await m.db.insert(m.schema.users).values({ id, email: `${id}@example.com` });
    return id;
  }

  function call(uid: string, method: string, path: string, body?: unknown) {
    return m.app.request(path, {
      method,
      headers: { Authorization: `Bearer ${uid}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  // Units and categories are global lookup tables that migrations may seed, so
  // test rows get a unique suffix instead of truncating them.
  async function seedLookups(userId: string) {
    const suffix = Math.random().toString(36).slice(2, 8);
    const [unit] = await m.db.insert(m.schema.units)
      .values({ name: `Test unit ${suffix}`, abbreviation: `t${suffix}` })
      .returning({ id: m.schema.units.id });
    const [category] = await m.db.insert(m.schema.ingredientCategories)
      .values({ name: `Test category ${suffix}` })
      .returning({ id: m.schema.ingredientCategories.id });
    const ingredientIds: number[] = [];
    for (const name of ['Honey', 'Water', 'Yeast']) {
      const [ing] = await m.db.insert(m.schema.ingredients)
        .values({ userId, name, categoryId: category.id })
        .returning({ id: m.schema.ingredients.id });
      ingredientIds.push(ing.id);
    }
    return { unitId: unit.id, ingredientIds };
  }

  const INSTRUCTIONS = '1. Sanitize everything.\n2. Mix honey and water.\n3. Pitch yeast.\n\n4. Rack after two weeks.';

  it('copies the recipe (instructions and ingredients in order) but none of the batch history', async () => {
    const uid = await createUser('owner');
    const { unitId, ingredientIds } = await seedLookups(uid);
    const { schema: s, db } = m;
    const { eq, asc } = m.orm;

    const [source] = await db.insert(s.meadBatches)
      .values({
        userId: uid,
        name: 'Traditional',
        description: 'Orange blossom',
        gallons: 1,
        startDate: new Date('2026-01-01T00:00:00Z'),
        recipeInstructions: INSTRUCTIONS,
        color: '#c58f2c',
        preferredVolumeUnitId: unitId,
        isPublic: true,
        fermentationCompleted: true,
        fermentationCompletedAt: new Date('2026-02-01T00:00:00Z'),
      })
      .returning();

    // Insert ingredients in reverse so id order differs from ingredient id order.
    const amounts = [3, 1, 0.5];
    for (const i of [2, 1, 0]) {
      await db.insert(s.batchIngredients).values({
        batchId: source.id, ingredientId: ingredientIds[i], amount: amounts[i], unitId, notes: `note ${i}`,
      });
    }

    // Batch history that must stay with the original.
    await db.insert(s.fermentationReadings).values({ batchId: source.id, specificGravity: 1.1 });
    await db.insert(s.notes).values({ batchId: source.id, userId: uid, content: 'Smells great' });
    await db.insert(s.batchPhotos).values({ batchId: source.id, userId: uid, url: 'https://example.com/a.jpg' });
    await db.insert(s.bottlings).values({ batchId: source.id, date: new Date(), bottleCount: 5, bottleSize: 750 });
    await db.insert(s.reminders).values({ batchId: source.id, remindDate: new Date(), message: 'Rack' });

    const startDate = '2026-12-01T00:00:00.000Z';
    const res = await call(uid, 'POST', `/api/batches/${source.id}/duplicate`, { name: 'Traditional again', startDate });
    expect(res.status).toBe(201);
    const copy = (await res.json()) as { id: number; name: string; recipeInstructions: string | null; startDate: string };
    expect(copy.id).not.toBe(source.id);
    expect(copy.name).toBe('Traditional again');
    expect(copy.recipeInstructions).toBe(INSTRUCTIONS);
    expect(new Date(copy.startDate).toISOString()).toBe(startDate);

    const [stored] = await db.select().from(s.meadBatches).where(eq(s.meadBatches.id, copy.id));
    expect(stored).toMatchObject({
      recipeInstructions: INSTRUCTIONS,
      color: '#c58f2c',
      description: 'Orange blossom',
      gallons: 1,
      preferredVolumeUnitId: unitId,
      isPublic: false,
      fermentationCompleted: false,
      fermentationCompletedAt: null,
      publicImportCount: 0,
    });

    const copiedIngredients = await db.select().from(s.batchIngredients)
      .where(eq(s.batchIngredients.batchId, copy.id))
      .orderBy(asc(s.batchIngredients.id));
    expect(copiedIngredients.map((r) => [r.ingredientId, r.amount, r.unitId, r.notes])).toEqual([
      [ingredientIds[2], 0.5, unitId, 'note 2'],
      [ingredientIds[1], 1, unitId, 'note 1'],
      [ingredientIds[0], 3, unitId, 'note 0'],
    ]);

    for (const table of [s.fermentationReadings, s.notes, s.batchPhotos, s.bottlings, s.reminders]) {
      const rows = await db.select({ id: table.id }).from(table).where(eq(table.batchId, copy.id));
      expect(rows).toHaveLength(0);
    }

    // The original keeps its instructions and history.
    const [original] = await db.select().from(s.meadBatches).where(eq(s.meadBatches.id, source.id));
    expect(original.recipeInstructions).toBe(INSTRUCTIONS);
  });

  it('copies empty instructions as null', async () => {
    const uid = await createUser('owner');
    const [source] = await m.db.insert(m.schema.meadBatches)
      .values({ userId: uid, name: 'Plain', gallons: 1, startDate: new Date() })
      .returning({ id: m.schema.meadBatches.id });

    const res = await call(uid, 'POST', `/api/batches/${source.id}/duplicate`, {
      name: 'Plain again', startDate: new Date().toISOString(),
    });
    expect(res.status).toBe(201);
    const copy = (await res.json()) as { name: string; recipeInstructions: string | null };
    expect(copy.name).toBe('Plain again');
    expect(copy.recipeInstructions).toBeNull();
  });

  it("refuses to duplicate another user's batch", async () => {
    const owner = await createUser('owner');
    const other = await createUser('other');
    const [source] = await m.db.insert(m.schema.meadBatches)
      .values({ userId: owner, name: 'Secret', gallons: 1, startDate: new Date(), recipeInstructions: 'Do not copy' })
      .returning({ id: m.schema.meadBatches.id });

    const res = await call(other, 'POST', `/api/batches/${source.id}/duplicate`, {
      name: 'Stolen', startDate: new Date().toISOString(),
    });
    expect(res.status).toBe(404);
  });
});
