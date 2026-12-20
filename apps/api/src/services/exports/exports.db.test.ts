import { randomBytes } from 'crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Database-backed tests for the batch CSV and account JSON exports, through
// the real app and middleware. Like hydrometers.db.test.ts they run against
// TEST_DATABASE_URL and are skipped when it is unset. They use their own
// database next to it (<name>_exports), created on first run, so they can
// truncate tables while the hydrometer tests run in parallel. Never point
// TEST_DATABASE_URL at real data.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const describeDb = TEST_DATABASE_URL ? describe : describe.skip;

let exportsDatabaseUrl: URL | undefined;
if (TEST_DATABASE_URL) {
  exportsDatabaseUrl = new URL(TEST_DATABASE_URL);
  exportsDatabaseUrl.pathname = `${exportsDatabaseUrl.pathname}_exports`;
  process.env.DATABASE_URL = exportsDatabaseUrl.toString();
  process.env.HYDROMETER_TOKEN_KEY ??= randomBytes(32).toString('hex');
  process.env.STRIPE_SECRET_KEY ??= 'offline_fixture';
}

// The bearer token is the uid, so a test signs in as anyone it seeded.
vi.mock('../../firebaseAdmin.js', () => ({
  admin: {
    auth: () => ({
      verifyIdToken: async (token: string) => ({ uid: token, email: `${token}@example.com`, email_verified: true }),
      getUser: async () => { throw new Error('seed the user first'); },
    }),
  },
}));

type Modules = {
  db: typeof import('../../drizzleClient.js')['db'];
  pool: typeof import('../../drizzleClient.js')['pool'];
  schema: typeof import('../../db/schema.js');
  orm: typeof import('drizzle-orm');
  setup: typeof import('../hydrometers/setup.js');
  app: typeof import('../../app.js')['app'];
  accountExport: typeof import('./accountExport.js');
};

let m: Modules;

describeDb('data exports (database)', () => {
  beforeAll(async () => {
    const { Client } = await import('pg');
    const admin = new Client({ connectionString: TEST_DATABASE_URL });
    await admin.connect();
    const name = decodeURIComponent(exportsDatabaseUrl!.pathname.slice(1));
    const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (exists.rowCount === 0) await admin.query(`CREATE DATABASE "${name.replace(/"/g, '""')}"`);
    await admin.end();

    const client = await import('../../drizzleClient.js');
    const { migrate } = await import('drizzle-orm/node-postgres/migrator');
    await migrate(client.db, { migrationsFolder: 'drizzle' });
    m = {
      db: client.db,
      pool: client.pool,
      schema: await import('../../db/schema.js'),
      orm: await import('drizzle-orm'),
      setup: await import('../hydrometers/setup.js'),
      app: (await import('../../app.js')).app,
      accountExport: await import('./accountExport.js'),
    };
  });

  afterAll(async () => {
    await m?.pool.end();
  });

  let ref: { gal: { id: number }; gram: { id: number }; ml: { id: number }; carbonation: { id: number }; fermaid: { id: number } };

  beforeEach(async () => {
    const { sql } = m.orm;
    const s = m.schema;
    await m.db.execute(sql`TRUNCATE users, units, ingredient_categories, carbonation_types RESTART IDENTITY CASCADE`);
    const [gal] = await m.db.insert(s.units).values({ name: 'Gallon', abbreviation: 'gal', key: 'gallons' }).returning({ id: s.units.id });
    const [gram] = await m.db.insert(s.units).values({ name: 'Gram', abbreviation: 'g', key: 'grams' }).returning({ id: s.units.id });
    const [ml] = await m.db.insert(s.units).values({ name: 'Milliliter', abbreviation: 'ml', key: 'ml' }).returning({ id: s.units.id });
    const [category] = await m.db.insert(s.ingredientCategories).values({ name: 'Nutrient' }).returning({ id: s.ingredientCategories.id });
    const [carbonation] = await m.db.insert(s.carbonationTypes).values({ name: 'Sparkling' }).returning({ id: s.carbonationTypes.id });
    const [fermaid] = await m.db.insert(s.ingredients).values({ name: 'Fermaid-O', categoryId: category.id }).returning({ id: s.ingredients.id });
    ref = { gal, gram, ml, carbonation, fermaid };
  });

  // --- helpers ---

  const get = (path: string, uid: string, method = 'GET') =>
    m.app.request(path, { method, headers: { Authorization: `Bearer ${uid}` } });

  // Every pooled connection is back in the pool: no export left its snapshot
  // transaction open.
  function expectAllConnectionsReleased() {
    expect(m.pool.totalCount - m.pool.idleCount).toBe(0);
  }

  async function createUser(id: string) {
    await m.db.insert(m.schema.users).values({ id, email: `${id}@example.com` });
    return id;
  }

  // A batch with one of every journal entry type, a hydrometer attached with
  // a calibration offset, and two readings.
  async function seedBatch(userId: string, name = 'Miód, "the good one" 🍯') {
    const s = m.schema;
    const { gal, gram, ml, carbonation, fermaid } = ref;

    const [batch] = await m.db.insert(s.meadBatches)
      .values({ userId, name, gallons: 1, startDate: new Date('2026-01-01T00:00:00Z'), preferredVolumeUnitId: gal.id, labelUrl: 'https://example.com/label.png' })
      .returning({ id: s.meadBatches.id });
    const batchId = batch.id;
    const at = (iso: string) => new Date(iso);

    await m.db.insert(s.batchIngredients).values({ batchId, ingredientId: fermaid.id, amount: 5, unitId: gram.id });
    await m.db.insert(s.fermentationReadings).values([
      { batchId, date: at('2026-01-01T10:00:00Z'), specificGravity: 1.1, notes: 'OG, measured twice' },
      { batchId, date: at('2026-02-01T10:00:00Z'), specificGravity: 1.002, isFinal: true },
    ]);
    await m.db.insert(s.temperatureReadings).values({ batchId, date: at('2026-01-02T10:00:00Z'), temperature: 68, unit: 'F' });
    await m.db.insert(s.phReadings).values({ batchId, date: at('2026-01-03T10:00:00Z'), phValue: 3.6 });
    await m.db.insert(s.stepFeeds).values({
      batchId, userId, date: at('2026-01-04T10:00:00Z'), preFeedingSg: 1.02, postFeedingSg: 1.04,
      volumeChange: 0.25, volumeChangeUnitId: gal.id, ingredientsNote: '1 lb wildflower', notes: 'line 1\nline 2',
    });
    await m.db.insert(s.nutrientAdditions).values({ batchId, userId, ingredientId: fermaid.id, unitId: gram.id, amount: 2.5, date: at('2026-01-05T10:00:00Z'), note: '=1+1' });
    await m.db.insert(s.tastingNotes).values({ batchId, userId, date: at('2026-03-01T10:00:00Z'), rating: 4, notes: 'Floral, "dry"' });
    await m.db.insert(s.notes).values({ batchId, userId, title: 'Racked', content: 'To secondary', date: at('2026-01-20T10:00:00Z') });
    await m.db.insert(s.bottlings).values({ batchId, date: at('2026-04-01T10:00:00Z'), bottleCount: 12, bottleSize: 375, unitId: ml.id, carbonationTypeId: carbonation.id });
    await m.db.insert(s.batchPhotos).values({ batchId, userId, url: 'https://example.com/photo.jpg', caption: 'Pitch day', date: at('2026-01-01T09:00:00Z') });
    await m.db.insert(s.reminders).values({ batchId, remindDate: at('2026-05-01T10:00:00Z'), message: 'Check clarity' });

    const [hydrometer] = await m.db.insert(s.hydrometers)
      .values({ userId, brand: 'rapt_pill', externalKey: 'pill-123', name: 'Pill, Blue' })
      .returning({ id: s.hydrometers.id });
    const [attachment] = await m.db.insert(s.hydrometerAttachments)
      .values({ hydrometerId: hydrometer.id, batchId, startedAt: at('2026-01-01T00:00:00Z'), gravityOffset: 0.002 })
      .returning({ id: s.hydrometerAttachments.id });
    await m.db.insert(s.hydrometerReadings).values([
      { hydrometerId: hydrometer.id, attachmentId: attachment.id, recordedAt: at('2026-01-01T12:00:00Z'), specificGravityRaw: 1.098, temperatureC: 20.5, battery: 99, rawPayload: { marker: 'RAW-PAYLOAD-MARKER' } },
      { hydrometerId: hydrometer.id, attachmentId: attachment.id, recordedAt: at('2026-01-01T13:00:00Z'), specificGravityRaw: 1.0975, temperatureC: null, battery: 98.5, rawPayload: {} },
    ]);
    // An unattached reading.
    await m.db.insert(s.hydrometerReadings).values({ hydrometerId: hydrometer.id, recordedAt: new Date(), specificGravityRaw: 1.0, rawPayload: { marker: 'RAW-PAYLOAD-MARKER' } });

    return { batchId, hydrometerId: hydrometer.id, attachmentId: attachment.id };
  }

  // The body as text, checking it starts with a UTF-8 BOM (Response.text()
  // would silently drop one).
  async function csvText(res: Response) {
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    return new TextDecoder().decode(bytes.slice(3));
  }

  // Splits on CRLF (cells here hold no CRLF).
  function csvLines(text: string) {
    return text.split('\r\n').filter(Boolean);
  }

  // --- batch CSV ---

  describe('GET /api/batches/:id/export.csv', () => {
    it('writes every journal entry, then the hydrometer readings', async () => {
      const userId = await createUser('owner');
      const { batchId } = await seedBatch(userId);

      const res = await get(`/api/batches/${batchId}/export.csv`, userId);
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toBe('text/csv; charset=utf-8');
      expect(res.headers.get('content-disposition')).toMatch(/^attachment; filename="Mi_d, _the good one_ __ journal \d{4}-\d{2}-\d{2}\.csv"; filename\*=UTF-8''Mi%C3%B3d%2C%20_the%20good%20one_%20%F0%9F%8D%AF%20journal%20/);

      const text = await csvText(res);
      const lines = csvLines(text);
      expect(lines[0]).toBe('local_time,utc_time,type,gravity,final_reading,temperature,temperature_unit,ph,gravity_before,gravity_after,volume_change,volume_change_unit,ingredient,amount,amount_unit,rating,bottle_count,bottle_size,bottle_size_unit,carbonation,device,battery,title,notes,url');
      const types = lines.slice(1).map((line) => line.split(',')[2]);
      expect(types).toEqual([
        'photo', 'gravity', 'temperature', 'ph', 'step_feed', 'addition', 'note', 'gravity', 'tasting', 'bottling',
        'hydrometer', 'hydrometer',
      ]);

      expect(lines).toContain('2026-01-01 10:00:00,2026-01-01T10:00:00.000Z,gravity,1.1,,,,,,,,,,,,,,,,,,,,"OG, measured twice",');
      expect(lines).toContain('2026-02-01 10:00:00,2026-02-01T10:00:00.000Z,gravity,1.002,yes,,,,,,,,,,,,,,,,,,,,');
      expect(lines).toContain(`2026-01-05 10:00:00,2026-01-05T10:00:00.000Z,addition,,,,,,,,,,Fermaid-O,2.5,g,,,,,,,,,'=1+1,`);
      expect(lines).toContain('2026-03-01 10:00:00,2026-03-01T10:00:00.000Z,tasting,,,,,,,,,,,,,4,,,,,,,,"Floral, ""dry""",');
      expect(lines).toContain('2026-04-01 10:00:00,2026-04-01T10:00:00.000Z,bottling,,,,,,,,,,,,,,12,375,ml,Sparkling,,,,,');
      expect(lines).toContain('2026-01-01 12:00:00,2026-01-01T12:00:00.000Z,hydrometer,1.1,,20.5,C,,,,,,,,,,,,,,"Pill, Blue",99,,,');
      expect(lines).toContain('2026-01-01 13:00:00,2026-01-01T13:00:00.000Z,hydrometer,1.0995,,,,,,,,,,,,,,,,,"Pill, Blue",98.5,,,');
      // The step feed's notes hold an LF, so the row spans two lines.
      expect(text).toContain('step_feed,,,,,,1.02,1.04,0.25,gal,1 lb wildflower,,,,,,,,,,,"line 1\nline 2",');
      // Unattached readings belong to no batch.
      expect(types.filter((t) => t === 'hydrometer')).toHaveLength(2);
    });

    it('writes local_time in the requested zone and rejects unknown zones', async () => {
      const userId = await createUser('owner');
      const { batchId } = await seedBatch(userId);

      const res = await get(`/api/batches/${batchId}/export.csv?tz=America/New_York`, userId);
      expect(res.status).toBe(200);
      expect(await csvText(res)).toContain('2026-01-01 05:00:00,2026-01-01T10:00:00.000Z,gravity,1.1,');

      const bad = await get(`/api/batches/${batchId}/export.csv?tz=Not/AZone`, userId);
      expect(bad.status).toBe(400);
    });

    it("is 404 for another user's batch and for a missing one", async () => {
      const owner = await createUser('owner');
      const stranger = await createUser('stranger');
      const { batchId } = await seedBatch(owner);

      const theirs = await get(`/api/batches/${batchId}/export.csv`, stranger);
      expect(theirs.status).toBe(404);
      expect(await theirs.json()).toEqual({ error: 'Batch not found' });

      expect((await get(`/api/batches/${batchId + 1000}/export.csv`, owner)).status).toBe(404);
      expect((await get('/api/batches/abc/export.csv', owner)).status).toBe(404);
    });

    it('is 404, not a server error, for ids outside the integer range', async () => {
      const owner = await createUser('owner');
      for (const id of ['2147483648', '99999999999999999999', '0', '-1', '1e3', '1.5']) {
        const res = await get(`/api/batches/${id}/export.csv`, owner);
        expect(res.status, id).toBe(404);
        expect(await res.json()).toEqual({ error: 'Batch not found' });
      }
      // The largest id still reaches the database (and finds nothing).
      expect((await get('/api/batches/2147483647/export.csv', owner)).status).toBe(404);
    });

    it('streams device readings in pages, in order, after the journal', async () => {
      const userId = await createUser('owner');
      const { batchId, attachmentId, hydrometerId } = await seedBatch(userId);
      const { sql } = m.orm;
      // A second device on the same batch, so pages interleave attachments.
      const [second] = await m.db.insert(m.schema.hydrometers)
        .values({ userId, brand: 'tilt', externalKey: 'tilt-red', name: 'Tilt' })
        .returning({ id: m.schema.hydrometers.id });
      const [secondAttachment] = await m.db.insert(m.schema.hydrometerAttachments)
        .values({ hydrometerId: second.id, batchId, startedAt: new Date('2026-01-01T00:00:00Z'), gravityOffset: 0 })
        .returning({ id: m.schema.hydrometerAttachments.id });
      // 4,500 readings over 1,500 timestamps with microseconds, so pages split
      // inside a run of equal timestamps, split across both devices.
      await m.db.execute(sql`
        INSERT INTO hydrometer_readings (hydrometer_id, attachment_id, recorded_at, specific_gravity_raw, raw_payload)
        SELECT
          CASE WHEN g % 2 = 0 THEN ${hydrometerId}::int ELSE ${second.id}::int END,
          CASE WHEN g % 2 = 0 THEN ${attachmentId}::int ELSE ${secondAttachment.id}::int END,
          timestamptz '2026-02-01 00:00:00.123456+00' + (g / 3) * interval '1 minute', 1.05, '{}'::jsonb
        FROM generate_series(0, 4499) AS g
      `);

      const res = await get(`/api/batches/${batchId}/export.csv`, userId);
      expect(res.status).toBe(200);
      const lines = csvLines(await csvText(res)).slice(1);
      const types = lines.map((line) => line.split(',')[2]);
      const journalLines = types.indexOf('hydrometer');
      expect(journalLines).toBe(10);
      const hydrometerLines = lines.slice(journalLines);
      expect(hydrometerLines).toHaveLength(4502);
      expect(hydrometerLines.every((line) => line.split(',')[2] === 'hydrometer')).toBe(true);
      const times = hydrometerLines.map((line) => Date.parse(line.split(',')[1]));
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(hydrometerLines.filter((line) => line.includes(',Tilt,'))).toHaveLength(2250);
      expectAllConnectionsReleased();
    });

    it('is 404, not an empty CSV, when the batch is deleted after the route checked it', async () => {
      const userId = await createUser('owner');
      const { batchId } = await seedBatch(userId);
      // The export's snapshot takes its connection with a bare pool.connect()
      // (queries pass a callback). Delete the batch just before it does, after
      // the route's ownership check has passed.
      const { Client } = await import('pg');
      const connect = m.pool.connect.bind(m.pool) as (...args: unknown[]) => unknown;
      const spy = vi.spyOn(m.pool, 'connect').mockImplementation(((...args: unknown[]) => {
        if (args.length > 0) return connect(...args);
        return (async () => {
          const other = new Client({ connectionString: exportsDatabaseUrl!.toString() });
          await other.connect();
          try {
            await other.query('DELETE FROM mead_batches WHERE id = $1', [batchId]);
          } finally {
            await other.end();
          }
          return connect();
        })();
      }) as typeof m.pool.connect);
      try {
        const res = await get(`/api/batches/${batchId}/export.csv`, userId);
        expect(res.status).toBe(404);
        expect(await res.json()).toEqual({ error: 'Batch not found' });
        expect(spy.mock.calls.some((args) => args.length === 0)).toBe(true);
      } finally {
        spy.mockRestore();
      }
      expectAllConnectionsReleased();
    });

    it('answers HEAD without leaving a transaction open', async () => {
      const userId = await createUser('owner');
      const { batchId } = await seedBatch(userId);
      const res = await get(`/api/batches/${batchId}/export.csv`, userId, 'HEAD');
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toBe('text/csv; charset=utf-8');
      expectAllConnectionsReleased();
    });

    it('needs a signed-in user', async () => {
      const res = await m.app.request('/api/batches/1/export.csv');
      expect(res.status).toBe(401);
    });
  });

  // --- account JSON ---

  describe('GET /api/users/me/export.json', () => {
    async function exportFor(uid: string) {
      const res = await get('/api/users/me/export.json', uid);
      expect(res.status).toBe(200);
      const text = await res.text();
      return { res, text, body: JSON.parse(text) };
    }

    it("exports the caller's data and only theirs", async () => {
      const userId = await createUser('owner');
      const stranger = await createUser('stranger');
      const { batchId, hydrometerId } = await seedBatch(userId);
      const { batchId: strangerBatchId } = await seedBatch(stranger, 'Not yours');
      await m.db.insert(m.schema.batchComments).values([
        { batchId: strangerBatchId, userId, content: 'Looks great' },
        { batchId: strangerBatchId, userId, content: 'Deleted comment', deletedAt: new Date() },
        { batchId, userId: stranger, content: "Stranger's comment" },
      ]);
      await m.db.insert(m.schema.batchLikes).values({ batchId: strangerBatchId, userId });

      const { res, body, text } = await exportFor(userId);
      expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8');
      expect(res.headers.get('content-disposition')).toMatch(/^attachment; filename="meadcorner-export-\d{4}-\d{2}-\d{2}\.json"/);

      expect(body.schemaVersion).toBe(1);
      expect(new Date(body.exportedAt).toString()).not.toBe('Invalid Date');
      expect(body.profile).toMatchObject({ id: userId, email: 'owner@example.com' });

      expect(body.batches).toHaveLength(1);
      const [batch] = body.batches;
      expect(batch).toMatchObject({ id: batchId, labelUrl: 'https://example.com/label.png', preferredVolumeUnit: 'gal' });
      expect(batch.ingredients).toEqual([expect.objectContaining({ ingredientId: ref.fermaid.id, ingredient: 'Fermaid-O', category: 'Nutrient', amount: 5, unit: 'g' })]);
      expect(batch.gravityReadings).toHaveLength(2);
      expect(batch.temperatureReadings).toHaveLength(1);
      expect(batch.phReadings).toHaveLength(1);
      expect(batch.stepFeeds[0]).toMatchObject({ gravityBefore: 1.02, gravityAfter: 1.04, volumeChangeUnit: 'gal' });
      expect(batch.additions[0]).toMatchObject({ ingredientId: ref.fermaid.id, ingredient: 'Fermaid-O', category: 'Nutrient', amount: 2.5, unit: 'g' });
      expect(batch.tastingNotes[0]).toMatchObject({ rating: 4 });
      expect(batch.notes[0]).toMatchObject({ title: 'Racked' });
      expect(batch.bottlings[0]).toMatchObject({ bottleCount: 12, carbonation: 'Sparkling', bottleSizeUnit: 'ml' });
      expect(batch.photos[0]).toMatchObject({ url: 'https://example.com/photo.jpg', caption: 'Pitch day' });
      expect(batch.reminders[0]).toMatchObject({ message: 'Check clarity', isComplete: false });
      expect(batch.hydrometerAttachments).toHaveLength(1);
      expect(batch.hydrometerAttachments[0]).toMatchObject({ hydrometerId, hydrometerName: 'Pill, Blue', gravityOffset: 0.002 });
      expect(batch.hydrometerAttachments[0].readings.map((r: { specificGravity: number }) => r.specificGravity)).toEqual([1.1, 1.0995]);

      expect(body.hydrometers).toEqual([expect.objectContaining({ id: hydrometerId, name: 'Pill, Blue', deviceIdentity: 'pill-123' })]);
      expect(body.hydrometers[0].unattachedReadings).toHaveLength(1);

      expect(body.comments.map((c: { content: string }) => c.content)).toEqual(['Looks great']);
      expect(body.likes).toEqual([expect.objectContaining({ batchId: strangerBatchId })]);
      expect(text).not.toContain('Not yours');
      expect(text).not.toContain("Stranger's comment");
    });

    it('never includes ingest tokens, tag tokens or raw device payloads', async () => {
      const userId = await createUser('owner');
      await seedBatch(userId);
      const setup = await m.setup.getHydrometerSetup(userId, 'https://api.test');
      const ingestToken = setup.urls.rapt.split('/').pop()!;
      const [tokenRow] = await m.db.select().from(m.schema.hydrometerIngestTokens);
      const [tagSet] = await m.db.insert(m.schema.tagSets).values({ userId }).returning({ id: m.schema.tagSets.id });
      const tagToken = 'T'.repeat(32);
      await m.db.insert(m.schema.tags).values({ userId, token: tagToken, tagSetId: tagSet.id, recipientName: 'Sam' });

      const { body, text } = await exportFor(userId);
      expect(body.tags).toEqual([expect.objectContaining({ recipientName: 'Sam', tagSetId: tagSet.id })]);
      expect(body.tags[0]).not.toHaveProperty('token');
      expect(ingestToken.length).toBeGreaterThan(10);
      expect(text).not.toContain(ingestToken);
      expect(text).not.toContain(tokenRow.tokenHash);
      expect(text).not.toContain(tokenRow.tokenCiphertext);
      expect(text).not.toContain(tagToken);
      expect(text).not.toContain('RAW-PAYLOAD-MARKER');
      expect(text).not.toMatch(/token|rawPayload|secret/i);
    });

    it('pages through more readings than fit in one query, in order, without repeats', async () => {
      const userId = await createUser('owner');
      const { attachmentId, hydrometerId } = await seedBatch(userId);
      const { sql } = m.orm;
      // 4,500 readings sharing 1,500 timestamps with microseconds, so pages
      // split inside a run of equal timestamps.
      await m.db.execute(sql`
        INSERT INTO hydrometer_readings (hydrometer_id, attachment_id, recorded_at, specific_gravity_raw, raw_payload)
        SELECT ${hydrometerId}, ${attachmentId},
          timestamptz '2026-02-01 00:00:00.123456+00' + (g / 3) * interval '1 minute', 1.05, '{}'::jsonb
        FROM generate_series(0, 4499) AS g
      `);

      const { body } = await exportFor(userId);
      const readings: { recordedAt: string }[] = body.batches[0].hydrometerAttachments[0].readings;
      expect(readings).toHaveLength(4502);
      const times = readings.map((r) => Date.parse(r.recordedAt));
      expect(times).toEqual([...times].sort((a, b) => a - b));
    });

    it('tells apart custom ingredients that share a name and category', async () => {
      const userId = await createUser('owner');
      const { batchId } = await seedBatch(userId);
      const s = m.schema;
      const [category] = await m.db.select({ id: s.ingredientCategories.id }).from(s.ingredientCategories);
      const [first, second] = await m.db.insert(s.ingredients).values([
        { name: 'House blend', categoryId: category.id, userId },
        { name: 'House blend', categoryId: category.id, userId },
      ]).returning({ id: s.ingredients.id });
      await m.db.insert(s.batchIngredients).values({ batchId, ingredientId: second.id, amount: 1, unitId: ref.gram.id });
      await m.db.insert(s.nutrientAdditions).values({ batchId, userId, ingredientId: first.id, unitId: ref.gram.id, amount: 1, date: new Date('2026-01-06T10:00:00Z') });

      const { body } = await exportFor(userId);
      expect(body.customIngredients.map((i: { id: number }) => i.id)).toEqual([first.id, second.id]);
      const [batch] = body.batches;
      expect(batch.ingredients.filter((i: { ingredient: string }) => i.ingredient === 'House blend'))
        .toEqual([expect.objectContaining({ ingredientId: second.id })]);
      expect(batch.additions.filter((a: { ingredient: string }) => a.ingredient === 'House blend'))
        .toEqual([expect.objectContaining({ ingredientId: first.id })]);
    });

    it('reads one snapshot: a backfill committing mid-export moves no reading out of both sections', async () => {
      const userId = await createUser('owner');
      const { attachmentId, hydrometerId } = await seedBatch(userId);
      const s = m.schema;
      const { eq, isNull, and } = m.orm;

      const chunks = m.accountExport.accountExportChunks(userId);
      let text = '';
      // Read up to the start of the hydrometers section: the attachment's
      // readings are written, the unattached ones are not.
      for (;;) {
        const next = await chunks.next();
        expect(next.done).toBe(false);
        text += next.value;
        if (text.endsWith('"hydrometers":[')) break;
      }

      // A backfill attaches the unattached reading and commits.
      await m.db.update(s.hydrometerReadings)
        .set({ attachmentId })
        .where(and(eq(s.hydrometerReadings.hydrometerId, hydrometerId), isNull(s.hydrometerReadings.attachmentId)));

      for await (const chunk of chunks) text += chunk;
      const body = JSON.parse(text);
      expect(body.batches[0].hydrometerAttachments[0].readings).toHaveLength(2);
      expect(body.hydrometers[0].unattachedReadings).toHaveLength(1);
      expectAllConnectionsReleased();
    });

    it('releases its connection when the download stops early', async () => {
      const userId = await createUser('owner');
      await seedBatch(userId);
      const chunks = m.accountExport.accountExportChunks(userId);
      await chunks.next();
      expect(m.pool.totalCount - m.pool.idleCount).toBe(1);
      await chunks.return(undefined);
      expectAllConnectionsReleased();

      // Through the route: cancelling the body closes the export.
      const res = await get('/api/users/me/export.json', userId);
      expect(res.status).toBe(200);
      const reader = res.body!.getReader();
      await reader.read();
      await reader.cancel();
      expectAllConnectionsReleased();
    });

    it('ends a statement that stalls on a lock and gives back its slot', async () => {
      const { inSnapshot } = await import('./snapshot.js');
      const { sql } = m.orm;
      // Another session holds a lock the export's read has to wait for.
      const locker = await m.pool.connect();
      try {
        await locker.query('BEGIN');
        await locker.query('LOCK TABLE users IN ACCESS EXCLUSIVE MODE');
        const chunks = inSnapshot(
          async function* (tx) {
            yield 'start';
            await tx.execute(sql`SELECT count(*) FROM users`);
            yield 'never';
          },
          undefined,
          { statementMs: 200, idleInTransactionMs: 60_000 },
        );
        expect((await chunks.next()).value).toBe('start');
        const err = await chunks.next().then(() => undefined, (e: Error & { cause?: Error }) => e);
        expect(err?.cause?.message ?? err?.message).toMatch(/statement timeout/);
      } finally {
        await locker.query('ROLLBACK');
        locker.release();
      }
      expectAllConnectionsReleased();
    });

    it('lets the server end a transaction left idle between chunks', async () => {
      const { inSnapshot } = await import('./snapshot.js');
      const { sql } = m.orm;
      const chunks = inSnapshot(
        async function* (tx) {
          yield 'start';
          await tx.execute(sql`SELECT 1`);
          yield 'never';
        },
        undefined,
        { statementMs: 60_000, idleInTransactionMs: 200 },
      );
      expect((await chunks.next()).value).toBe('start');
      await new Promise((resolve) => setTimeout(resolve, 600));
      await expect(chunks.next()).rejects.toThrow();
      expectAllConnectionsReleased();
    });

    it('releases its slot and connection when the client goes away mid-query', async () => {
      const { inSnapshot, MAX_ACTIVE_EXPORTS } = await import('./snapshot.js');
      const { sql } = m.orm;
      const userId = await createUser('owner');
      const stalled = Array.from({ length: MAX_ACTIVE_EXPORTS }, () => {
        const abort = new AbortController();
        const chunks = inSnapshot(async function* (tx) {
          yield 'start';
          await tx.execute(sql`SELECT pg_sleep(30)`);
          yield 'never';
        }, abort.signal);
        return { abort, chunks };
      });
      for (const { chunks } of stalled) expect((await chunks.next()).value).toBe('start');
      const pending = Promise.allSettled(stalled.map(({ chunks }) => chunks.next()));
      await new Promise((resolve) => setTimeout(resolve, 100));
      // Every slot is taken by a stalled query.
      expect((await get('/api/users/me/export.json', userId)).status).toBe(503);

      const started = Date.now();
      for (const { abort } of stalled) abort.abort();
      for (const result of await pending) expect(result.status).toBe('rejected');
      expect(Date.now() - started).toBeLessThan(5_000);
      expectAllConnectionsReleased();

      const res = await get('/api/users/me/export.json', userId);
      expect(res.status).toBe(200);
      await res.arrayBuffer();
      expectAllConnectionsReleased();
    });

    it('caps exports running at once and answers 503 past the cap', async () => {
      const userId = await createUser('owner');
      const { batchId } = await seedBatch(userId);
      const { MAX_ACTIVE_EXPORTS } = await import('./snapshot.js');
      const running = Array.from({ length: MAX_ACTIVE_EXPORTS }, () => m.accountExport.accountExportChunks(userId));
      for (const chunks of running) expect((await chunks.next()).done).toBe(false);

      // More busy attempts than the hourly limit of 10: a busy answer gives
      // its attempt back, so none of them use up the quota.
      for (let i = 0; i < 12; i++) {
        const busy = await get('/api/users/me/export.json', userId);
        expect(busy.status).toBe(503);
        expect(busy.headers.get('retry-after')).toBe('30');
      }
      expect((await get(`/api/batches/${batchId}/export.csv`, userId)).status).toBe(503);
      // The exports already running hold the only connections exports use.
      expect(m.pool.totalCount - m.pool.idleCount).toBe(MAX_ACTIVE_EXPORTS);

      for (const chunks of running) await chunks.return(undefined);
      const res = await get('/api/users/me/export.json', userId);
      expect(res.status).toBe(200);
      await res.arrayBuffer();
      expectAllConnectionsReleased();
    });

    it('exports an empty account', async () => {
      const userId = await createUser('newcomer');
      const { body } = await exportFor(userId);
      expect(body).toMatchObject({ batches: [], hydrometers: [], tags: [], comments: [], likes: [], customIngredients: [] });
    });

    it('limits how often a user can export', async () => {
      const userId = await createUser('eager');
      const statuses = [];
      for (let i = 0; i < 11; i++) {
        const res = await get('/api/users/me/export.json', userId);
        await res.arrayBuffer();
        statuses.push(res.status);
      }
      expect(statuses.slice(0, 10).every((s) => s === 200)).toBe(true);
      expect(statuses[10]).toBe(429);
      // Someone else is unaffected.
      await createUser('patient');
      const patient = await get('/api/users/me/export.json', 'patient');
      expect(patient.status).toBe(200);
      // Read the body: an unread stream holds its snapshot connection.
      await patient.arrayBuffer();
    });
  });
});
