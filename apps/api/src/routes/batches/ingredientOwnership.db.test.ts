import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Database-backed tests: importing a public batch must not leave the importer
// pointing at the author's private ingredients, and migration 0009 repairs rows
// that already do. Runs against a throwaway Postgres named by
// TEST_DATABASE_URL and is skipped when it is unset. Every test truncates the
// tables it uses, so never point this at real data.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const describeDb = TEST_DATABASE_URL ? describe : describe.skip;

if (TEST_DATABASE_URL) {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.STRIPE_SECRET_KEY ??= 'offline_fixture';
}

// The bearer token is the caller's uid.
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

describeDb('ingredient ownership across users (database)', () => {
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

  let unitId: number;
  let categoryId: number;

  beforeEach(async () => {
    const { sql } = m.orm;
    await m.db.execute(sql`TRUNCATE users, mead_batches, ingredients, ingredient_categories, units RESTART IDENTITY CASCADE`);
    for (const id of ['author', 'importer']) {
      await m.db.insert(m.schema.users).values({ id, email: `${id}@example.com` });
    }
    [{ id: unitId }] = await m.db.insert(m.schema.units).values({ name: 'gram', abbreviation: 'g' }).returning({ id: m.schema.units.id });
    [{ id: categoryId }] = await m.db.insert(m.schema.ingredientCategories).values({ name: 'Honey' }).returning({ id: m.schema.ingredientCategories.id });
  });

  async function ingredient(userId: string | null, name: string) {
    const [row] = await m.db.insert(m.schema.ingredients).values({ userId, name, categoryId }).returning({ id: m.schema.ingredients.id });
    return row.id;
  }

  async function batch(userId: string, isPublic = false) {
    const [row] = await m.db.insert(m.schema.meadBatches)
      .values({ userId, name: 'Traditional', gallons: 1, startDate: new Date(), isPublic })
      .returning({ id: m.schema.meadBatches.id });
    return row.id;
  }

  async function addIngredient(batchId: number, ingredientId: number) {
    await m.db.insert(m.schema.batchIngredients).values({ batchId, ingredientId, amount: 1, unitId });
  }

  async function ingredientsOfBatch(batchId: number) {
    const { eq } = m.orm;
    return m.db
      .select({ ingredientId: m.schema.ingredients.id, owner: m.schema.ingredients.userId, name: m.schema.ingredients.name })
      .from(m.schema.batchIngredients)
      .innerJoin(m.schema.ingredients, eq(m.schema.batchIngredients.ingredientId, m.schema.ingredients.id))
      .where(eq(m.schema.batchIngredients.batchId, batchId));
  }

  it('gives the importer their own copy of the author\'s private ingredients', async () => {
    const shared = await ingredient(null, 'Water');
    const secret = await ingredient('author', 'Secret blend');
    const source = await batch('author', true);
    await addIngredient(source, shared);
    await addIngredient(source, secret);

    const res = await m.app.request(`/api/batches/${source}/import`, {
      method: 'POST',
      headers: { Authorization: 'Bearer importer' },
    });
    expect(res.status).toBe(201);
    const imported = (await res.json()) as { id: number };

    const rows = await ingredientsOfBatch(imported.id);
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.name === 'Water')).toMatchObject({ ingredientId: shared, owner: null });
    const copy = rows.find((r) => r.name === 'Secret blend');
    expect(copy?.owner).toBe('importer');
    expect(copy?.ingredientId).not.toBe(secret);
  });

  it('reuses the importer\'s matching ingredient instead of making another', async () => {
    const secret = await ingredient('author', 'Secret blend');
    const mine = await ingredient('importer', 'Secret blend');
    const source = await batch('author', true);
    await addIngredient(source, secret);

    const res = await m.app.request(`/api/batches/${source}/import`, {
      method: 'POST',
      headers: { Authorization: 'Bearer importer' },
    });
    const imported = (await res.json()) as { id: number };
    expect(await ingredientsOfBatch(imported.id)).toEqual([{ ingredientId: mine, owner: 'importer', name: 'Secret blend' }]);
  });

  it('migration 0009 repoints existing cross-owner references', async () => {
    const { sql } = m.orm;
    const secret = await ingredient('author', 'Secret blend');
    const authorBatch = await batch('author');
    const importerBatch = await batch('importer');
    await addIngredient(authorBatch, secret);
    await addIngredient(importerBatch, secret);
    await m.db.insert(m.schema.nutrientAdditions)
      .values({ batchId: importerBatch, userId: 'importer', ingredientId: secret, unitId, amount: 1, date: new Date() });

    const statements = readFileSync('drizzle/0009_repair-cross-owner-ingredients.sql', 'utf8').split('--> statement-breakpoint');
    for (const statement of statements) await m.db.execute(sql.raw(statement));

    expect(await ingredientsOfBatch(authorBatch)).toEqual([{ ingredientId: secret, owner: 'author', name: 'Secret blend' }]);
    const [repaired] = await ingredientsOfBatch(importerBatch);
    expect(repaired.owner).toBe('importer');
    expect(repaired.ingredientId).not.toBe(secret);

    const additions = await m.db.select({ ingredientId: m.schema.nutrientAdditions.ingredientId }).from(m.schema.nutrientAdditions);
    expect(additions).toEqual([{ ingredientId: repaired.ingredientId }]);

    // Running it again changes nothing.
    const before = await m.db.select().from(m.schema.ingredients);
    for (const statement of statements) await m.db.execute(sql.raw(statement));
    expect(await m.db.select().from(m.schema.ingredients)).toEqual(before);
  });
});
