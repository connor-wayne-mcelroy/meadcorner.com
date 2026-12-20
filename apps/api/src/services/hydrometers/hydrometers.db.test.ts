import { randomBytes } from 'crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Database-backed tests for hydrometer ingest and attachments. They run
// against a throwaway Postgres named by TEST_DATABASE_URL and are skipped when
// it is unset. Locally:
//   docker compose up -d postgres
//   docker exec mead-corner-db psql -U postgres -c "create database mead_corner_test"
//   TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/mead_corner_test pnpm --filter @meadcorner/api test
// Every test truncates the tables it uses, so never point this at real data.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const describeDb = TEST_DATABASE_URL ? describe : describe.skip;

if (TEST_DATABASE_URL) {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.HYDROMETER_TOKEN_KEY ??= randomBytes(32).toString('hex');
  process.env.STRIPE_SECRET_KEY ??= 'offline_fixture';
}

// The app module imports firebase-admin, which needs real credentials at
// import time. Hooks never touch it.
vi.mock('../../firebaseAdmin.js', () => ({
  admin: { auth: () => ({ verifyIdToken: async () => { throw new Error('not in tests'); } }) },
}));

type Modules = {
  db: typeof import('../../drizzleClient.js')['db'];
  pool: typeof import('../../drizzleClient.js')['pool'];
  schema: typeof import('../../db/schema.js');
  orm: typeof import('drizzle-orm');
  ingest: typeof import('./ingest.js');
  attachments: typeof import('./attachments.js');
  setup: typeof import('./setup.js');
  queries: typeof import('./queries.js');
  retention: typeof import('./retention.js');
  app: typeof import('../../app.js')['app'];
};

let m: Modules;

describeDb('hydrometers (database)', () => {
  beforeAll(async () => {
    const client = await import('../../drizzleClient.js');
    const { migrate } = await import('drizzle-orm/node-postgres/migrator');
    await migrate(client.db, { migrationsFolder: 'drizzle' });
    m = {
      db: client.db,
      pool: client.pool,
      schema: await import('../../db/schema.js'),
      orm: await import('drizzle-orm'),
      ingest: await import('./ingest.js'),
      attachments: await import('./attachments.js'),
      setup: await import('./setup.js'),
      queries: await import('./queries.js'),
      retention: await import('./retention.js'),
      app: (await import('../../app.js')).app,
    };
  });

  afterAll(async () => {
    await m?.pool.end();
  });

  beforeEach(async () => {
    const { sql } = m.orm;
    await m.db.execute(sql`TRUNCATE users, mead_batches, hydrometer_ingest_tokens, hydrometers, hydrometer_attachments, hydrometer_readings RESTART IDENTITY CASCADE`);
  });

  // --- helpers ---

  async function createUser(id = 'user-1') {
    await m.db.insert(m.schema.users).values({ id, email: `${id}@example.com` });
    return id;
  }

  async function createBatch(userId: string, name = 'Traditional') {
    const [batch] = await m.db.insert(m.schema.meadBatches)
      .values({ userId, name, gallons: 1, startDate: new Date() })
      .returning({ id: m.schema.meadBatches.id });
    return batch.id;
  }

  async function tokenFor(userId: string) {
    const setup = await m.setup.getHydrometerSetup(userId, 'https://api.test');
    return setup.urls.tilt.split('/').pop()!;
  }

  function tiltReading(token: string, overrides: Record<string, unknown> = {}) {
    return m.ingest.ingestReading({
      brand: 'tilt',
      token,
      body: { Color: 'Purple', SG: '1.050', Temp: '68', ...overrides },
      rawPayload: {},
    });
  }

  async function readings() {
    const { asc } = m.orm;
    return m.db.select().from(m.schema.hydrometerReadings).orderBy(asc(m.schema.hydrometerReadings.id));
  }

  async function backdateReading(readingId: number, interval: string) {
    const { sql, eq } = m.orm;
    await m.db.update(m.schema.hydrometerReadings)
      .set({ recordedAt: sql`now() - ${interval}::interval` })
      .where(eq(m.schema.hydrometerReadings.id, readingId));
  }

  // Waits until `count` backends are blocked on a lock, so a test can be sure
  // its concurrent operations are queued behind a lock it holds.
  async function waitForLockWaiters(count: number) {
    const { sql } = m.orm;
    for (let i = 0; i < 100; i++) {
      const result = await m.db.execute<{ n: number }>(sql`
        SELECT count(*)::int AS n FROM pg_stat_activity
        WHERE datname = current_database() AND wait_event_type = 'Lock'
      `);
      if (result.rows[0].n >= count) return;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(`Timed out waiting for ${count} lock waiter(s)`);
  }

  async function intervalViolations() {
    const { sql } = m.orm;
    const result = await m.db.execute(sql`
      SELECT r.id FROM hydrometer_readings r
      JOIN hydrometer_attachments a ON a.id = r.attachment_id
      WHERE r.recorded_at < a.started_at OR (a.ended_at IS NOT NULL AND r.recorded_at >= a.ended_at)
    `);
    return result.rows;
  }

  async function onlyHydrometerId() {
    const rows = await m.db.select({ id: m.schema.hydrometers.id }).from(m.schema.hydrometers);
    expect(rows).toHaveLength(1);
    return rows[0].id;
  }

  // --- setup & tokens ---

  describe('setup and tokens', () => {
    it('creates one token and shows the same URLs again', async () => {
      const userId = await createUser();
      const first = await m.setup.getHydrometerSetup(userId, 'https://api.test');
      const again = await m.setup.getHydrometerSetup(userId, 'https://api.test');
      expect(again.urls).toEqual(first.urls);
      expect(first.urls.rapt).toMatch(/^https:\/\/api\.test\/hooks\/rapt\/[a-f0-9]{32}$/);
      expect(first.urls.tilt.split('/').pop()).toBe(first.urls.rapt.split('/').pop());
    });

    it('creates exactly one active token under concurrent first calls', async () => {
      const userId = await createUser();
      const results = await Promise.all(Array.from({ length: 5 }, () => m.setup.getHydrometerSetup(userId, 'https://api.test')));
      expect(new Set(results.map((r) => r.urls.tilt)).size).toBe(1);
    });

    it('rotation invalidates the old URL', async () => {
      const userId = await createUser();
      const oldToken = await tokenFor(userId);
      const rotated = await m.setup.rotateIngestToken(userId, 'https://api.test');
      const newToken = rotated.urls.tilt.split('/').pop()!;
      expect(newToken).not.toBe(oldToken);
      expect(await tiltReading(oldToken)).toEqual({ status: 'unknown_token' });
      expect(await tiltReading(newToken)).toMatchObject({ status: 'stored' });
    });
  });

  // --- ingest ---

  describe('ingest', () => {
    it('rejects unknown tokens', async () => {
      expect(await tiltReading('a'.repeat(32))).toEqual({ status: 'unknown_token' });
    });

    it('discovers a hydrometer on first report and reuses it', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const first = await tiltReading(token);
      const second = await tiltReading(token, { Color: 'PURPLE', SG: '1.049' });
      expect(first).toMatchObject({ status: 'stored' });
      expect(second).toMatchObject({ status: 'stored' });

      const [device] = await m.queries.listHydrometers(userId);
      expect(device).toMatchObject({ brand: 'tilt', name: 'Purple Tilt', externalKey: 'purple', status: 'reporting' });
      expect(await readings()).toHaveLength(2);
      expect((await readings())[0]).toMatchObject({ specificGravityRaw: 1.05, temperatureC: 20, attachmentId: null });
    });

    it('keeps brands apart even with the same identity', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      await tiltReading(token, { Color: 'Red' });
      await m.ingest.ingestReading({ brand: 'rapt_pill', token, body: { name: 'Red', gravity: 1.05 }, rawPayload: {} });
      expect(await m.queries.listHydrometers(userId)).toHaveLength(2);
    });

    it('drops identical readings inside the duplicate window', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      await tiltReading(token);
      expect(await tiltReading(token)).toMatchObject({ status: 'duplicate' });
      expect(await tiltReading(token, { SG: '1.0499' })).toMatchObject({ status: 'stored' });
      expect(await readings()).toHaveLength(2);
    });

    it('accepts an identical reading once the window has passed', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const first = await tiltReading(token);
      if (first.status !== 'stored') throw new Error('expected stored');
      await backdateReading(first.readingId, '2 minutes');
      expect(await tiltReading(token)).toMatchObject({ status: 'stored' });
    });

    it('creates one hydrometer under simultaneous first reports', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const outcomes = await Promise.all([1.050, 1.049, 1.048, 1.047, 1.046].map((sg) => tiltReading(token, { SG: sg })));
      expect(outcomes.every((o) => o.status === 'stored')).toBe(true);
      await onlyHydrometerId();
      expect(await readings()).toHaveLength(5);
    });

    it('enforces the device cap under simultaneous first reports', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const { MAX_HYDROMETERS_PER_USER } = await import('./common.js');
      await m.db.insert(m.schema.hydrometers).values(
        Array.from({ length: MAX_HYDROMETERS_PER_USER - 1 }, (_, i) => ({
          userId, brand: 'tilt' as const, externalKey: `existing-${i}`, name: `Existing ${i}`,
        })),
      );
      const outcomes = await Promise.all([tiltReading(token, { Color: 'Black' }), tiltReading(token, { Color: 'Pink' })]);
      expect(outcomes.map((o) => o.status).sort()).toEqual(['rejected', 'stored']);

      const [tokenRow] = await m.db.select().from(m.schema.hydrometerIngestTokens);
      expect(tokenRow.lastRejectionReason).toMatch(/Device limit reached/);
    });

    it('rejects payloads with no identifiable device, recording it on the token', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      expect(await tiltReading(token, { Color: '' })).toMatchObject({ status: 'rejected' });
      const [tokenRow] = await m.db.select().from(m.schema.hydrometerIngestTokens);
      expect(tokenRow.lastRejectionReason).toBe('No device name or color in the payload');
      expect(await m.queries.listHydrometers(userId)).toHaveLength(0);
    });

    it('discards unusable readings but discovers the device and records why', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);

      // First report is unusable (a Pill lying on the bench): the device still
      // appears so setup can show it as connected.
      expect(await tiltReading(token, { SG: '1.400' })).toMatchObject({ status: 'discarded' });
      const [device] = await m.queries.listHydrometers(userId);
      expect(device).toMatchObject({ name: 'Purple Tilt', status: 'waiting' });
      expect(device.lastRejectionReason).toMatch(/outside 0.980–1.200; is the hydrometer floating in liquid\?/);
      expect(await readings()).toHaveLength(0);

      expect(await tiltReading(token)).toMatchObject({ status: 'stored' });
      expect(await tiltReading(token, { SG: 'garbage' })).toMatchObject({ status: 'discarded' });
      expect(await readings()).toHaveLength(1);
    });

    it('acknowledges non-telemetry RAPT events without storing anything', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const outcome = await m.ingest.ingestReading({
        brand: 'rapt_pill', token, rawPayload: {},
        body: { event: 'alert', deviceId: 'abc', name: 'Pill', data: { gravity: 1.05 } },
      });
      expect(outcome).toEqual({ status: 'ignored', reason: 'Ignored "alert" event' });
      expect(await m.queries.listHydrometers(userId)).toHaveLength(0);
    });

    it('stores a real RAPT Data Stream reading keyed by deviceId', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const body = {
        event: 'telemetry', deviceId: 'ec-64-c9-3c-a2-ec_HASH46C67075', deviceType: 'PillHydrometer',
        name: 'RAPT Pill', timestamp: '2026-10-17T23:44:14.952Z',
        data: { temperature: 20, gravity: 1.05, battery: 100, rssi: -60 },
      };
      expect(await m.ingest.ingestReading({ brand: 'rapt_pill', token, body, rawPayload: body }))
        .toMatchObject({ status: 'stored' });
      // Renamed in RAPT: same hydrometer, no duplicate.
      const renamed = { ...body, name: 'Red Pill', data: { ...body.data, gravity: 1.049 } };
      expect(await m.ingest.ingestReading({ brand: 'rapt_pill', token, body: renamed, rawPayload: renamed }))
        .toMatchObject({ status: 'stored' });

      const devices = await m.queries.listHydrometers(userId);
      expect(devices).toHaveLength(1);
      expect(devices[0]).toMatchObject({
        brand: 'rapt_pill', name: 'RAPT Pill', externalKey: 'ec-64-c9-3c-a2-ec_hash46c67075', lastBattery: 100, lastRssi: -60,
      });
      expect((await readings())[0].rawPayload).toEqual(body);
    });
  });

  // --- attachments ---

  describe('attachments', () => {
    it('assigns new readings to the open attachment and moves cleanly', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchA = await createBatch(userId, 'A');
      const batchB = await createBatch(userId, 'B');
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();

      const { attachment: a } = await m.attachments.attachHydrometer({ userId, hydrometerId, batchId: batchA });
      await tiltReading(token, { SG: '1.045' });
      const moved = await m.attachments.attachHydrometer({ userId, hydrometerId, batchId: batchB });
      expect(moved.endedAttachmentId).toBe(a.id);
      // Same values as the last reading on batch A, right after the move:
      // a fresh attachment means a fresh duplicate comparison.
      expect(await tiltReading(token, { SG: '1.045' })).toMatchObject({ status: 'stored' });

      const rows = await readings();
      expect(rows.map((r) => r.attachmentId)).toEqual([null, a.id, moved.attachment.id]);
    });

    it('re-attaching to the same batch is a no-op', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();
      const first = await m.attachments.attachHydrometer({ userId, hydrometerId, batchId });
      const second = await m.attachments.attachHydrometer({ userId, hydrometerId, batchId });
      expect(second.attachment.id).toBe(first.attachment.id);
    });

    it('keeps every reading attached and inside its interval under concurrent moves', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batches = [await createBatch(userId, 'A'), await createBatch(userId, 'B')];
      const first = await tiltReading(token);
      if (first.status !== 'stored') throw new Error('setup failed');
      const hydrometerId = first.hydrometerId;
      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId: batches[0] });

      const work: Promise<unknown>[] = [];
      for (let i = 0; i < 20; i++) {
        work.push(tiltReading(token, { SG: (1.06 - i * 0.001).toFixed(4) }));
        if (i % 4 === 0) {
          work.push(m.attachments.attachHydrometer({ userId, hydrometerId, batchId: batches[(i / 4 + 1) % 2] }));
        }
      }
      await Promise.all(work);

      const later = (await readings()).filter((r) => r.id !== first.readingId);
      expect(later).toHaveLength(20);
      expect(later.every((r) => r.attachmentId !== null)).toBe(true);
      expect(await intervalViolations()).toHaveLength(0);

      const { sql } = m.orm;
      const open = await m.db.execute(sql`SELECT count(*)::int AS n FROM hydrometer_attachments WHERE ended_at IS NULL`);
      expect(open.rows[0]).toEqual({ n: 1 });
    });

    it('serializes ingest behind a move that holds the hydrometer lock', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchA = await createBatch(userId, 'A');
      const batchB = await createBatch(userId, 'B');
      const first = await tiltReading(token);
      if (first.status !== 'stored') throw new Error('setup failed');
      const hydrometerId = first.hydrometerId;
      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId: batchA });

      // Hold the hydrometer lock from a separate connection, queue an ingest
      // and a move behind it, then release.
      const blocker = await m.pool.connect();
      try {
        await blocker.query('BEGIN');
        await blocker.query('SELECT id FROM hydrometers WHERE id = $1 FOR UPDATE', [hydrometerId]);
        const ingest = tiltReading(token, { SG: '1.030' });
        const move = m.attachments.attachHydrometer({ userId, hydrometerId, batchId: batchB });
        await waitForLockWaiters(2);
        await blocker.query('COMMIT');
        const [ingested, moved] = await Promise.all([ingest, move]);
        expect(ingested).toMatchObject({ status: 'stored' });
        expect(moved.attachment.batchId).toBe(batchB);
      } finally {
        blocker.release();
      }

      const last = (await readings()).at(-1)!;
      expect(last.attachmentId).not.toBeNull();
      expect(await intervalViolations()).toHaveLength(0);
    });

    it('detaches, leaving later readings unattached', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();
      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId });
      const { endedAttachment } = await m.attachments.detachHydrometer(userId, hydrometerId);
      expect(endedAttachment?.endedAt).toBeInstanceOf(Date);
      await tiltReading(token, { SG: '1.040' });
      expect((await readings()).at(-1)?.attachmentId).toBeNull();
      expect(await m.attachments.detachHydrometer(userId, hydrometerId)).toEqual({ endedAttachment: null });
    });

    it('refuses a detach aimed at an attachment that is no longer open', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchA = await createBatch(userId, 'A');
      const batchB = await createBatch(userId, 'B');
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();
      const { attachment: onA } = await m.attachments.attachHydrometer({ userId, hydrometerId, batchId: batchA });
      // Moved to B elsewhere; batch A's page is now stale.
      const { attachment: onB } = await m.attachments.attachHydrometer({ userId, hydrometerId, batchId: batchB });

      await expect(m.attachments.detachHydrometer(userId, hydrometerId, onA.id))
        .rejects.toMatchObject({ status: 409, message: expect.stringMatching(/moved to another batch/) });
      const [device] = await m.queries.listHydrometers(userId);
      expect(device.currentAttachment?.id).toBe(onB.id);

      // The right attachment id detaches; afterwards a repeat is refused too.
      expect((await m.attachments.detachHydrometer(userId, hydrometerId, onB.id)).endedAttachment?.id).toBe(onB.id);
      await expect(m.attachments.detachHydrometer(userId, hydrometerId, onB.id))
        .rejects.toMatchObject({ status: 409, message: expect.stringMatching(/no longer attached/) });
    });

    it('enforces ownership of hydrometers and batches', async () => {
      const owner = await createUser('owner');
      const other = await createUser('other');
      const token = await tokenFor(owner);
      const ownersBatch = await createBatch(owner);
      const othersBatch = await createBatch(other);
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();

      await expect(m.attachments.attachHydrometer({ userId: other, hydrometerId, batchId: othersBatch }))
        .rejects.toMatchObject({ status: 404, message: 'Hydrometer not found' });
      await expect(m.attachments.attachHydrometer({ userId: owner, hydrometerId, batchId: othersBatch }))
        .rejects.toMatchObject({ status: 404, message: 'Batch not found' });
      expect(await m.queries.getHydrometerDetail(other, hydrometerId)).toBeNull();
      expect(await m.queries.getBatchHydrometerReadings(other, ownersBatch, 200)).toBeNull();
    });
  });

  // --- backfill ---

  describe('backfill', () => {
    async function deviceWithHistory() {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      const first = await tiltReading(token, { SG: '1.090' });
      const second = await tiltReading(token, { SG: '1.080' });
      const third = await tiltReading(token, { SG: '1.070' });
      if (first.status !== 'stored' || second.status !== 'stored' || third.status !== 'stored') throw new Error('setup failed');
      await backdateReading(first.readingId, '40 days');
      await backdateReading(second.readingId, '3 days');
      await backdateReading(third.readingId, '1 day');
      return { userId, token, batchId, hydrometerId: first.hydrometerId };
    }

    const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

    it('previews and claims exactly the same readings', async () => {
      const { userId, batchId, hydrometerId } = await deviceWithHistory();
      const preview = await m.attachments.previewBackfill(userId, hydrometerId, daysAgo(5));
      expect(preview.readingCount).toBe(2);

      const result = await m.attachments.attachHydrometer({ userId, hydrometerId, batchId, backfillFrom: daysAgo(5) });
      expect(result.claimedReadings).toBe(2);
      expect(result.attachment.isBackfill).toBe(true);

      const rows = await readings();
      expect(rows.filter((r) => r.attachmentId === result.attachment.id)).toHaveLength(2);
      expect(rows.filter((r) => r.attachmentId === null)).toHaveLength(1);
    });

    it('rejects future, too-old and overlapping starts', async () => {
      const { userId, batchId, hydrometerId } = await deviceWithHistory();
      await expect(m.attachments.attachHydrometer({ userId, hydrometerId, batchId, backfillFrom: new Date(Date.now() + 60_000) }))
        .rejects.toMatchObject({ status: 422, message: 'The backfill start must be in the past' });
      await expect(m.attachments.attachHydrometer({ userId, hydrometerId, batchId, backfillFrom: daysAgo(31) }))
        .rejects.toMatchObject({ status: 422 });
      await expect(m.attachments.previewBackfill(userId, hydrometerId, daysAgo(31)))
        .rejects.toMatchObject({ status: 422 });

      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId, backfillFrom: daysAgo(2) });
      await expect(m.attachments.previewBackfill(userId, hydrometerId, daysAgo(5)))
        .rejects.toMatchObject({ status: 422, message: 'This hydrometer is attached to a batch; earlier readings belong to that batch' });

      await m.attachments.detachHydrometer(userId, hydrometerId);
      const otherBatch = await createBatch(userId, 'Other');
      await expect(m.attachments.attachHydrometer({ userId, hydrometerId, batchId: otherBatch, backfillFrom: daysAgo(5) }))
        .rejects.toMatchObject({ status: 422, message: expect.stringMatching(/belong to an earlier attachment/) });
    });

    it('leaves nothing half-done when a backfill is rejected', async () => {
      const { userId, batchId, hydrometerId } = await deviceWithHistory();
      const batchB = await createBatch(userId, 'B');
      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId });
      await expect(m.attachments.attachHydrometer({ userId, hydrometerId, batchId: batchB, backfillFrom: daysAgo(5) }))
        .rejects.toMatchObject({ status: 422 });
      const [device] = await m.queries.listHydrometers(userId);
      expect(device.currentAttachment?.batchId).toBe(batchId);
    });
  });

  // --- calibration ---

  describe('calibration', () => {
    it('stores reference minus the nearest raw reading and applies it on read', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();
      const { attachment } = await m.attachments.attachHydrometer({ userId, hydrometerId, batchId });
      await tiltReading(token, { SG: '1.0480' });

      const result = await m.attachments.calibrateAttachment({ userId, attachmentId: attachment.id, referenceGravity: 1.051, at: new Date() });
      expect(result.gravityOffset).toBe(0.003);
      expect(result.reading.specificGravityRaw).toBe(1.048);

      const data = await m.queries.getBatchHydrometerReadings(userId, batchId, 200);
      expect(data?.attachments[0].latest).toMatchObject({ specificGravity: 1.051, specificGravityRaw: 1.048 });
      const populated = data?.attachments[0].series.filter((p) => p.readingCount > 0);
      expect(populated?.at(-1)?.specificGravity).toBe(1.051);
    });

    it('rejects large offsets and readings more than 2 hours away', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();
      const { attachment } = await m.attachments.attachHydrometer({ userId, hydrometerId, batchId });
      await tiltReading(token, { SG: '1.0480' });

      await expect(m.attachments.calibrateAttachment({ userId, attachmentId: attachment.id, referenceGravity: 1.08, at: new Date() }))
        .rejects.toMatchObject({ status: 422, message: expect.stringMatching(/limited to ±0.020/) });
      await expect(m.attachments.calibrateAttachment({ userId, attachmentId: attachment.id, referenceGravity: 1.05, at: new Date(Date.now() - 3 * 3_600_000) }))
        .rejects.toMatchObject({ status: 422, message: 'No reading from this hydrometer within 2 hours of that time' });
      await expect(m.attachments.calibrateAttachment({ userId: await createUser('intruder'), attachmentId: attachment.id, referenceGravity: 1.05, at: new Date() }))
        .rejects.toMatchObject({ status: 404 });
    });
  });

  // --- archive ---

  describe('archive and restore', () => {
    it('archives, ignores further readings, and restores', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();
      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId });

      const archived = await m.attachments.archiveHydrometer(userId, hydrometerId);
      expect(archived.endedAttachment).not.toBeNull();
      expect(await tiltReading(token, { SG: '1.030' })).toMatchObject({ status: 'archived' });
      expect(await readings()).toHaveLength(1);
      await expect(m.attachments.attachHydrometer({ userId, hydrometerId, batchId }))
        .rejects.toMatchObject({ status: 409 });

      await m.attachments.restoreHydrometer(userId, hydrometerId);
      expect(await tiltReading(token, { SG: '1.030' })).toMatchObject({ status: 'stored' });
    });

    it('restore respects the active-device cap', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();
      await m.attachments.archiveHydrometer(userId, hydrometerId);
      const { MAX_HYDROMETERS_PER_USER } = await import('./common.js');
      await m.db.insert(m.schema.hydrometers).values(
        Array.from({ length: MAX_HYDROMETERS_PER_USER }, (_, i) => ({
          userId, brand: 'tilt' as const, externalKey: `existing-${i}`, name: `Existing ${i}`,
        })),
      );
      await expect(m.attachments.restoreHydrometer(userId, hydrometerId)).rejects.toMatchObject({ status: 409 });
    });
  });

  // --- series ---

  describe('batch readings', () => {
    it('downsamples per attachment and reports the 24-hour change', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();
      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId });

      // Spread 30 readings over ~30 hours by backdating them.
      for (let i = 0; i < 30; i++) {
        const outcome = await tiltReading(token, { SG: (1.08 - i * 0.001).toFixed(4) });
        if (outcome.status !== 'stored') throw new Error('expected stored');
      }
      const { sql } = m.orm;
      await m.db.execute(sql`
        UPDATE hydrometer_attachments SET started_at = now() - interval '31 hours';
        UPDATE hydrometer_readings r SET recorded_at = now() - make_interval(hours => (30 - sub.n)::int)
        FROM (SELECT id, row_number() OVER (ORDER BY id) - 1 AS n FROM hydrometer_readings WHERE attachment_id IS NOT NULL) sub
        WHERE r.id = sub.id;
      `);

      const data = await m.queries.getBatchHydrometerReadings(userId, batchId, 10);
      const [attachment] = data!.attachments;
      expect(attachment.series.length).toBeGreaterThan(0);
      expect(attachment.series.length).toBeLessThanOrEqual(11);
      expect(attachment.series.reduce((sum, p) => sum + p.readingCount, 0)).toBe(30);
      expect(attachment.latest?.specificGravityRaw).toBe(1.051);
      // Latest is 1 hour ago; the earliest reading within 24h of it is 24h earlier.
      expect(attachment.change24h?.specificGravity).toBe(-0.024);
    });

    it('keeps outages as empty buckets and aligns attachments on one grid', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      await tiltReading(token, { Color: 'Red' });
      await tiltReading(token, { Color: 'Blue' });
      const [red, blue] = await m.queries.listHydrometers(userId);
      const { attachment: redAttachment } = await m.attachments.attachHydrometer({ userId, hydrometerId: red.id, batchId });
      const { attachment: blueAttachment } = await m.attachments.attachHydrometer({ userId, hydrometerId: blue.id, batchId });

      const { sql, eq } = m.orm;
      // Red: 10h ago → 5h ago, readings in the first two hours and the last
      // hour only. Blue: open since 8h ago, with a different offset.
      await m.db.update(m.schema.hydrometerAttachments)
        .set({ startedAt: sql`now() - interval '10 hours'`, endedAt: sql`now() - interval '5 hours'`, gravityOffset: 0.002 })
        .where(eq(m.schema.hydrometerAttachments.id, redAttachment.id));
      await m.db.update(m.schema.hydrometerAttachments)
        .set({ startedAt: sql`now() - interval '8 hours'`, gravityOffset: -0.001 })
        .where(eq(m.schema.hydrometerAttachments.id, blueAttachment.id));
      const reading = (hydrometerId: number, attachmentId: number, hoursAgo: number, sg: number) => ({
        hydrometerId, attachmentId, specificGravityRaw: sg, rawPayload: {},
        recordedAt: sql`now() - make_interval(mins => ${Math.round(hoursAgo * 60)})`,
      });
      await m.db.insert(m.schema.hydrometerReadings).values([
        reading(red.id, redAttachment.id, 9.9, 1.06),
        reading(red.id, redAttachment.id, 8.5, 1.058),
        reading(red.id, redAttachment.id, 5.5, 1.05),
        reading(blue.id, blueAttachment.id, 7.5, 1.055),
        reading(blue.id, blueAttachment.id, 0.5, 1.04),
      ]);

      const data = await m.queries.getBatchHydrometerReadings(userId, batchId, 10);
      // ~10 hours across 10 points; a little over an hour since time passes during the test.
      const bucketMs = data!.bucketSeconds! * 1000;
      expect(data!.bucketSeconds).toBeGreaterThanOrEqual(3600);
      expect(data!.bucketSeconds).toBeLessThan(3700);
      const [redSeries, blueSeries] = data!.attachments.map((a) => a.series);

      // Red spans ~6 hourly buckets; the outage in the middle stays empty.
      expect(redSeries.length).toBeGreaterThanOrEqual(5);
      expect(redSeries.filter((p) => p.readingCount === 0 && p.specificGravity === null).length).toBeGreaterThanOrEqual(2);
      expect(redSeries.filter((p) => p.readingCount > 0).map((p) => p.specificGravity)).toEqual([1.062, 1.06, 1.052]);
      expect(blueSeries.filter((p) => p.readingCount > 0).map((p) => p.specificGravity)).toEqual([1.054, 1.039]);

      // Same grid: every bucket start is a whole number of buckets from the first.
      const origin = redSeries[0].bucketStart.getTime();
      for (const point of [...redSeries, ...blueSeries]) {
        expect(Math.abs(((point.bucketStart.getTime() - origin) / bucketMs) % 1)).toBeLessThan(1e-6);
      }
      // Blue's open attachment runs up to now, with trailing buckets present.
      expect(blueSeries.at(-1)!.bucketStart.getTime()).toBeGreaterThan(Date.now() - 2 * 3_600_000);
    });

    it('returns an empty result for a batch without attachments', async () => {
      const userId = await createUser();
      const batchId = await createBatch(userId);
      expect(await m.queries.getBatchHydrometerReadings(userId, batchId, 200)).toEqual({ bucketSeconds: null, attachments: [] });
    });
  });

  describe('batch journal', () => {
    it('lists attachments with when they were made and the device\'s current name', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      const first = await tiltReading(token, { Color: 'Red' });
      if (first.status !== 'stored') throw new Error('setup failed');
      await backdateReading(first.readingId, '3 days');
      const hydrometerId = first.hydrometerId;

      const before = Date.now();
      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId, backfillFrom: new Date(before - 4 * 86_400_000) });
      await m.attachments.detachHydrometer(userId, hydrometerId);
      await m.queries.renameHydrometer(userId, hydrometerId, 'Basement Tilt');
      await m.attachments.archiveHydrometer(userId, hydrometerId);

      const [attachment] = (await m.queries.getBatchHydrometerJournal(userId, batchId))!.attachments;
      expect(attachment.isBackfill).toBe(true);
      // Backfilled: the interval starts days ago, but the attachment was made now.
      expect(attachment.startedAt.getTime()).toBeLessThan(before - 3 * 86_400_000);
      expect(attachment.createdAt.getTime()).toBeGreaterThanOrEqual(before - 5_000);
      expect(attachment.endedAt).not.toBeNull();
      expect(attachment.backfilledReadingCount).toBe(1);
      expect(attachment.backfilledFrom).toBeInstanceOf(Date);
      expect(attachment.backfilledFrom!.getTime()).toBeLessThan(before - 2 * 86_400_000);
      // Renamed and archived since: the current name is reported.
      expect(attachment.hydrometer).toEqual({ id: hydrometerId, name: 'Basement Tilt' });
    });

    it('counts a reading stored while a backfill waited for the lock as backfilled', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      const first = await tiltReading(token, { Color: 'Red' });
      if (first.status !== 'stored') throw new Error('setup failed');
      const hydrometerId = first.hydrometerId;
      await backdateReading(first.readingId, '10 days');

      // An ingest holds the lock and stores a reading after the attach's
      // transaction has started but before it gets the lock. The attach
      // claims it, so it counts as backfilled.
      const blocker = await m.pool.connect();
      let attach: ReturnType<typeof m.attachments.attachHydrometer>;
      try {
        await blocker.query('BEGIN');
        await blocker.query('SELECT id FROM hydrometers WHERE id = $1 FOR UPDATE', [hydrometerId]);
        attach = m.attachments.attachHydrometer({ userId, hydrometerId, batchId, backfillFrom: new Date(Date.now() - 86_400_000) });
        await waitForLockWaiters(1);
        await blocker.query(
          `INSERT INTO hydrometer_readings (hydrometer_id, recorded_at, specific_gravity_raw, raw_payload)
           VALUES ($1, clock_timestamp(), 1.05, '{}')`,
          [hydrometerId],
        );
        await blocker.query('COMMIT');
      } catch (error) {
        // End the transaction so the queued attach and later tests aren't left
        // waiting on its lock.
        await blocker.query('ROLLBACK').catch(() => {});
        throw error;
      } finally {
        blocker.release();
      }
      expect((await attach).claimedReadings).toBe(1);

      const [attachment] = (await m.queries.getBatchHydrometerJournal(userId, batchId))!.attachments;
      expect(attachment.backfilledReadingCount).toBe(1);
      expect(attachment.backfilledFrom).toEqual((await readings()).at(-1)!.recordedAt);
    });

    it('counts no backfilled readings for an empty backfill or a plain attach', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      const otherBatch = await createBatch(userId, 'Other');
      const first = await tiltReading(token, { Color: 'Red' });
      if (first.status !== 'stored') throw new Error('setup failed');
      const hydrometerId = first.hydrometerId;
      // The only earlier reading is outside the chosen window.
      await backdateReading(first.readingId, '3 days');

      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId, backfillFrom: new Date(Date.now() - 86_400_000) });
      // A reading after the attach belongs to it but wasn't backfilled.
      await tiltReading(token, { Color: 'Red', SG: '1.040' });
      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId: otherBatch });

      const [backfill] = (await m.queries.getBatchHydrometerJournal(userId, batchId))!.attachments;
      expect(backfill.isBackfill).toBe(true);
      expect(backfill.backfilledReadingCount).toBe(0);
      expect(backfill.backfilledFrom).toBeNull();
      const [plain] = (await m.queries.getBatchHydrometerJournal(userId, otherBatch))!.attachments;
      expect(plain.backfilledReadingCount).toBeNull();
      expect(plain.backfilledFrom).toBeNull();
    });

    it('leaves out empty intervals, even ones apart by less than a millisecond', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      await tiltReading(token, { Color: 'Red' });
      await tiltReading(token, { Color: 'Blue' });
      const [red, blue] = await m.queries.listHydrometers(userId);
      const { attachment: redAttachment } = await m.attachments.attachHydrometer({ userId, hydrometerId: red.id, batchId });
      const { attachment: blueAttachment } = await m.attachments.attachHydrometer({ userId, hydrometerId: blue.id, batchId });

      const { sql, eq } = m.orm;
      // Red: attached and immediately undone. Blue: ended 300µs after it started.
      await m.db.update(m.schema.hydrometerAttachments)
        .set({ endedAt: sql`${m.schema.hydrometerAttachments.startedAt}` })
        .where(eq(m.schema.hydrometerAttachments.id, redAttachment.id));
      await m.db.update(m.schema.hydrometerAttachments)
        .set({ endedAt: sql`${m.schema.hydrometerAttachments.startedAt} + interval '300 microseconds'` })
        .where(eq(m.schema.hydrometerAttachments.id, blueAttachment.id));

      const { attachments } = (await m.queries.getBatchHydrometerJournal(userId, batchId))!;
      expect(attachments.map((a) => a.id)).toEqual([blueAttachment.id]);
    });

    it('is only served to the batch owner', async () => {
      const owner = await createUser('owner');
      const other = await createUser('other');
      const batchId = await createBatch(owner);
      expect(await m.queries.getBatchHydrometerJournal(other, batchId)).toBeNull();
      expect(await m.queries.getBatchHydrometerJournal(owner, batchId)).toEqual({ attachments: [] });
    });
  });

  // --- cascades & retention ---

  describe('cascades and retention', () => {
    it('deleting a batch removes its attachments and readings', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();
      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId });
      await tiltReading(token, { SG: '1.040' });

      const { eq } = m.orm;
      await m.db.delete(m.schema.meadBatches).where(eq(m.schema.meadBatches.id, batchId));
      const rows = await readings();
      expect(rows).toHaveLength(1);
      expect(rows[0].attachmentId).toBeNull();
      expect(await m.db.select().from(m.schema.hydrometerAttachments)).toHaveLength(0);
    });

    it('stores a reading unattached when its batch is deleted mid-ingest', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();
      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId });

      // The batch delete is in flight (cascade has locked the attachment)
      // when the reading arrives; ingest must wait and then not reference it.
      const deleter = await m.pool.connect();
      try {
        await deleter.query('BEGIN');
        await deleter.query('DELETE FROM mead_batches WHERE id = $1', [batchId]);
        const ingest = tiltReading(token, { SG: '1.020' });
        await waitForLockWaiters(1);
        await deleter.query('COMMIT');
        expect(await ingest).toMatchObject({ status: 'stored' });
      } finally {
        deleter.release();
      }

      const rows = await readings();
      expect(rows).toHaveLength(2);
      expect(rows.at(-1)).toMatchObject({ specificGravityRaw: 1.02, attachmentId: null });
    });

    it('a batch delete waits for an in-flight reading and removes it with the batch', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();
      const { attachment } = await m.attachments.attachHydrometer({ userId, hydrometerId, batchId });

      // Simulate ingest holding its key-share lock on the open attachment.
      const ingester = await m.pool.connect();
      try {
        await ingester.query('BEGIN');
        await ingester.query('SELECT id FROM hydrometer_attachments WHERE id = $1 FOR KEY SHARE', [attachment.id]);
        await ingester.query(
          `INSERT INTO hydrometer_readings (hydrometer_id, attachment_id, recorded_at, specific_gravity_raw, raw_payload)
           VALUES ($1, $2, clock_timestamp(), 1.02, '{}')`,
          [hydrometerId, attachment.id],
        );
        const { eq } = m.orm;
        // .execute() starts the query now; a bare builder is lazy.
        const deletion = m.db.delete(m.schema.meadBatches).where(eq(m.schema.meadBatches.id, batchId)).execute();
        await waitForLockWaiters(1);
        await ingester.query('COMMIT');
        await deletion;
      } finally {
        ingester.release();
      }

      const rows = await readings();
      expect(rows.map((r) => r.attachmentId)).toEqual([null]);
    });

    it('attaching to a batch that is being deleted returns 404 and leaves the old attachment open', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchA = await createBatch(userId, 'A');
      const batchB = await createBatch(userId, 'B');
      await tiltReading(token);
      const hydrometerId = await onlyHydrometerId();
      await m.attachments.attachHydrometer({ userId, hydrometerId, batchId: batchA });

      const deleter = await m.pool.connect();
      try {
        await deleter.query('BEGIN');
        await deleter.query('DELETE FROM mead_batches WHERE id = $1', [batchB]);
        const attach = m.attachments.attachHydrometer({ userId, hydrometerId, batchId: batchB });
        // Swallow the rejection until asserted, so it isn't reported as unhandled.
        attach.catch(() => {});
        await waitForLockWaiters(1);
        await deleter.query('COMMIT');
        await expect(attach).rejects.toMatchObject({ status: 404, message: 'Batch not found' });
      } finally {
        deleter.release();
      }

      const [device] = await m.queries.listHydrometers(userId);
      expect(device.currentAttachment?.batchId).toBe(batchA);
    });

    it('deleting the account removes everything', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      await tiltReading(token);
      const { eq } = m.orm;
      await m.db.delete(m.schema.users).where(eq(m.schema.users.id, userId));
      expect(await m.db.select().from(m.schema.hydrometers)).toHaveLength(0);
      expect(await readings()).toHaveLength(0);
      expect(await m.db.select().from(m.schema.hydrometerIngestTokens)).toHaveLength(0);
    });

    it('cleans up only old unattached readings', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      const old = await tiltReading(token, { SG: '1.090' });
      const recent = await tiltReading(token, { SG: '1.080' });
      if (old.status !== 'stored' || recent.status !== 'stored') throw new Error('setup failed');
      await backdateReading(old.readingId, '31 days');
      await m.attachments.attachHydrometer({ userId, hydrometerId: old.hydrometerId, batchId });
      const attachedOld = await tiltReading(token, { SG: '1.070' });
      if (attachedOld.status !== 'stored') throw new Error('setup failed');
      await backdateReading(attachedOld.readingId, '60 days');

      m.retention.resetRetentionThrottle();
      expect(await m.retention.maybeRunRetentionCleanup()).toBe(1);
      expect((await readings()).map((r) => r.id)).toEqual([recent.readingId, attachedOld.readingId]);
      // Throttled: a second run inside the hour does nothing.
      expect(await m.retention.maybeRunRetentionCleanup()).toBe(0);
    });

    it('cleanup skips a reading that a concurrent backfill attaches', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const batchId = await createBatch(userId);
      const old = await tiltReading(token);
      if (old.status !== 'stored') throw new Error('setup failed');
      await backdateReading(old.readingId, '31 days');
      const [attachment] = await m.db.insert(m.schema.hydrometerAttachments)
        .values({ hydrometerId: old.hydrometerId, batchId, startedAt: new Date(Date.now() - 32 * 86_400_000) })
        .returning();

      // A "backfill" holds the row while attaching it; cleanup selects the
      // row as unattached, then waits on the lock.
      const backfill = await m.pool.connect();
      try {
        await backfill.query('BEGIN');
        await backfill.query('UPDATE hydrometer_readings SET attachment_id = $1 WHERE id = $2', [attachment.id, old.readingId]);
        m.retention.resetRetentionThrottle();
        const cleanup = m.retention.maybeRunRetentionCleanup();
        await waitForLockWaiters(1);
        await backfill.query('COMMIT');
        expect(await cleanup).toBe(0);
      } finally {
        backfill.release();
      }

      const [survivor] = await readings();
      expect(survivor).toMatchObject({ id: old.readingId, attachmentId: attachment.id });
    });
  });

  // --- through the real app ---

  describe('HTTP', () => {
    it('accepts readings on /hooks without Firebase auth and returns 200', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const res = await m.app.request(`/hooks/rapt/${token}`, {
        method: 'POST',
        body: '{"name": "Red Pill", "gravity": 1.052, "temperature": 19.5, "battery": 88, "rssi": -60}',
      });
      expect(res.status).toBe(200);
      const [device] = await m.queries.listHydrometers(userId);
      expect(device).toMatchObject({ brand: 'rapt_pill', name: 'Red Pill', lastBattery: 88, lastRssi: -60 });
    });

    it('accepts Tilt form posts', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const res = await m.app.request(`/hooks/tilt/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'SG=1.019&Temp=71.0&Color=ORANGE&Timepoint=43984.33&Beer=Undefined&Comment=',
      });
      expect(res.status).toBe(200);
      expect((await readings())[0]).toMatchObject({ specificGravityRaw: 1.019, temperatureC: 21.67 });
    });

    it('answers 200 for unusable readings, 422 for unidentifiable ones, 404 for unknown tokens', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);

      const unusable = await m.app.request(`/hooks/tilt/${token}`, { method: 'POST', body: '{"name": "Red", "gravity": 2}' });
      expect(unusable.status).toBe(200);
      expect(await unusable.json()).toEqual({
        ok: true, stored: false, note: 'Gravity 2 is outside 0.980–1.200; is the hydrometer floating in liquid?',
      });

      const unidentifiable = await m.app.request(`/hooks/tilt/${token}`, { method: 'POST', body: '{"gravity": 1.05}' });
      expect(unidentifiable.status).toBe(422);
      expect(await unidentifiable.json()).toEqual({ error: 'No device name or color in the payload' });

      const unknown = await m.app.request(`/hooks/tilt/${'b'.repeat(32)}`, { method: 'POST', body: '{}' });
      expect(unknown.status).toBe(404);
    });

    it('accepts the real RAPT Data Stream request shape over HTTP', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const res = await m.app.request(`/hooks/rapt/${token}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-RAPT-Signature': '7d896e22537eca777770105d582fb9',
          'X-RAPT-Timestamp': '1792280761066',
        },
        body: JSON.stringify({
          event: 'telemetry', deviceId: 'ec-64-c9-3c-a2-ec_HASH46C67075', deviceType: 'PillHydrometer',
          name: 'RAPT Pill', timestamp: '2026-10-17T23:44:14.952Z',
          data: { temperature: 20, gravity: 1.05, battery: 100, rssi: -60 },
        }),
      });
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true, stored: true });
    });

    it('serves the custom URL from setup and labels iSpindel posts', async () => {
      const userId = await createUser();
      const setup = await m.setup.getHydrometerSetup(userId, 'https://api.test');
      expect(setup.urls.custom).toBe(setup.urls.tilt.replace('/hooks/tilt/', '/hooks/custom/'));

      const iSpindel = await m.app.request(setup.urls.custom.replace('https://api.test', ''), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"name":"iSpindel000","ID":2032321,"token":"","angle":63.43,"temperature":22.06,"temp_units":"C","battery":4.13,"gravity":1.0626,"interval":900,"RSSI":-71}',
      });
      expect(iSpindel.status).toBe(200);
      expect(await iSpindel.json()).toEqual({ ok: true, stored: true });

      const stream = await m.app.request(setup.urls.custom.replace('https://api.test', ''), {
        method: 'POST',
        body: '{"name":"Node-RED","temp":68,"temp_unit":"F","gravity":1.040,"gravity_unit":"G","battery":4.0,"pressure":12,"bpm":30}',
      });
      expect(stream.status).toBe(200);

      const devices = await m.queries.listHydrometers(userId);
      expect(devices.map((d) => [d.brand, d.name, d.lastBattery]).sort()).toEqual([
        ['custom', 'Node-RED', 71],
        ['ispindel', 'iSpindel000', 90],
      ]);
      expect((await readings()).map((r) => r.specificGravityRaw)).toEqual([1.0626, 1.04]);
    });

    it('keeps one hydrometer when a sender switches between iSpindel and custom formats', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const iSpindelFormat = { name: 'GravMon', ID: 'e5d4b3', angle: 40, temperature: 20, temp_units: 'C', gravity: 1.05 };
      const customFormat = { name: 'gravmon', temp: 20, temp_unit: 'C', gravity: 1.049, gravity_unit: 'G' };

      const first = await m.ingest.ingestReading({ brand: 'ispindel', token, body: iSpindelFormat, rawPayload: {} });
      const second = await m.ingest.ingestReading({ brand: 'custom', token, body: customFormat, rawPayload: {} });
      expect(first).toMatchObject({ status: 'stored' });
      expect(second).toMatchObject({ status: 'stored' });

      const [device] = await m.queries.listHydrometers(userId);
      expect(await m.queries.listHydrometers(userId)).toHaveLength(1);
      expect(device).toMatchObject({ brand: 'ispindel', name: 'GravMon' });
      expect(await readings()).toHaveLength(2);
    });

    it('discovers one hydrometer from simultaneous first reports in both formats', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      await Promise.all([
        m.ingest.ingestReading({ brand: 'ispindel', token, body: { name: 'Spin', ID: 1, angle: 40, gravity: 1.05 }, rawPayload: {} }),
        m.ingest.ingestReading({ brand: 'custom', token, body: { name: 'Spin', gravity: 1.04 }, rawPayload: {} }),
      ]);
      expect(await m.queries.listHydrometers(userId)).toHaveLength(1);
      expect(await readings()).toHaveLength(2);
    });

    it('refuses an overlong custom stream name on the token instead of merging senders', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      const prefix = 'Fermenter '.repeat(10);
      for (const suffix of ['A', 'B']) {
        const res = await m.app.request(`/hooks/custom/${token}`, {
          method: 'POST',
          body: JSON.stringify({ name: `${prefix}${suffix}`, gravity: 1.05, gravity_unit: 'G' }),
        });
        expect(res.status).toBe(422);
        expect(await res.json()).toEqual({ error: 'Device name is longer than 100 characters; use a shorter name in the sender' });
      }
      const [tokenRow] = await m.db.select().from(m.schema.hydrometerIngestTokens);
      expect(tokenRow.lastRejectionReason).toBe('Device name is longer than 100 characters; use a shorter name in the sender');
      expect(await m.queries.listHydrometers(userId)).toHaveLength(0);
      expect(await readings()).toHaveLength(0);

      // 100 characters as Postgres counts them fits the external_key check
      const emojiName = '🍯'.repeat(100);
      const fits = await m.app.request(`/hooks/custom/${token}`, { method: 'POST', body: JSON.stringify({ name: emojiName, gravity: 1.05 }) });
      expect(fits.status).toBe(200);
      const [device] = await m.db.select().from(m.schema.hydrometers);
      expect(device.externalKey).toBe(emojiName);
    });

    it('still converts a labelled °Plato reading on the legacy RAPT and Tilt URLs', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      for (const [path, unit] of [['rapt', 'Plato (°P)'], ['tilt', '°P']]) {
        const res = await m.app.request(`/hooks/${path}/${token}`, {
          method: 'POST',
          body: JSON.stringify({ name: 'Red', temp: 20, temp_unit: 'C', gravity: 12, gravity_unit: unit }),
        });
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ ok: true, stored: true });
      }
      const brix = await m.app.request(`/hooks/tilt/${token}`, {
        method: 'POST',
        body: JSON.stringify({ name: 'Red', gravity: 12, gravity_unit: 'Brix' }),
      });
      expect(await brix.json()).toEqual({
        ok: true, stored: false, note: 'Gravity unit "Brix" is not supported; send G (SG) or P (°Plato)',
      });
      expect((await readings()).map((r) => r.specificGravityRaw)).toEqual([1.0484, 1.0484]);
    });

    it('keeps custom-path devices apart from a RAPT or Tilt device with the same name', async () => {
      const userId = await createUser();
      const token = await tokenFor(userId);
      await m.ingest.ingestReading({ brand: 'tilt', token, body: { name: 'Red', gravity: 1.05 }, rawPayload: {} });
      await m.ingest.ingestReading({ brand: 'custom', token, body: { name: 'Red', gravity: 1.05 }, rawPayload: {} });
      expect(await m.queries.listHydrometers(userId)).toHaveLength(2);
    });
  });
});
