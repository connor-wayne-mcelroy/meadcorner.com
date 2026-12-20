import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Database-backed tests for batch reminders and the cross-batch upcoming list.
// They run against a throwaway Postgres named by TEST_DATABASE_URL and are
// skipped when it is unset. See services/hydrometers/hydrometers.db.test.ts
// for local setup. Every test truncates the tables it uses, so never point
// this at real data.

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

const DAY = 86_400_000;

describeDb('reminders (database)', () => {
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
    await m.db.execute(sql`TRUNCATE users, mead_batches, reminders RESTART IDENTITY CASCADE`);
  });

  // --- helpers ---

  async function createUser(id: string) {
    await m.db.insert(m.schema.users).values({ id, email: `${id}@example.com` });
    return id;
  }

  async function createBatch(userId: string, name = 'Traditional') {
    const [batch] = await m.db.insert(m.schema.meadBatches)
      .values({ userId, name, gallons: 1, startDate: new Date() })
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

  async function addReminder(uid: string, batchId: number, message: string, remindDate: Date) {
    const res = await call(uid, 'POST', `/api/batches/${batchId}/reminders`, { message, remindDate: remindDate.toISOString() });
    expect(res.status).toBe(201);
    return (await res.json()) as { id: number; message: string; remindDate: string; isComplete: boolean; completedAt: string | null };
  }

  async function countReminders() {
    const rows = await m.db.select({ id: m.schema.reminders.id }).from(m.schema.reminders);
    return rows.length;
  }

  // --- per-batch CRUD ---

  it('creates, lists, updates, completes and deletes a reminder', async () => {
    const uid = await createUser('owner');
    const batchId = await createBatch(uid);

    const later = await addReminder(uid, batchId, 'Bottle', new Date(Date.now() + 90 * DAY));
    const soon = await addReminder(uid, batchId, '  Rack  ', new Date(Date.now() + 14 * DAY));
    expect(soon.message).toBe('Rack');
    expect(soon.isComplete).toBe(false);
    expect(soon.completedAt).toBeNull();

    let res = await call(uid, 'GET', `/api/batches/${batchId}/reminders`);
    expect(res.status).toBe(200);
    expect(((await res.json()) as { message: string }[]).map((r) => r.message)).toEqual(['Rack', 'Bottle']);

    const newDate = new Date(Date.now() + 21 * DAY).toISOString();
    res = await call(uid, 'PUT', `/api/batches/${batchId}/reminders/${soon.id}`, { message: 'Rack to secondary', remindDate: newDate });
    expect(res.status).toBe(200);
    const edited = (await res.json()) as { message: string; remindDate: string };
    expect(edited.message).toBe('Rack to secondary');
    expect(new Date(edited.remindDate).toISOString()).toBe(newDate);

    res = await call(uid, 'PUT', `/api/batches/${batchId}/reminders/${later.id}`, { isComplete: true });
    const done = (await res.json()) as { isComplete: boolean; completedAt: string | null };
    expect(done.isComplete).toBe(true);
    expect(done.completedAt).not.toBeNull();

    // Done reminders sort after open ones.
    res = await call(uid, 'GET', `/api/batches/${batchId}/reminders`);
    expect(((await res.json()) as { message: string }[]).map((r) => r.message)).toEqual(['Rack to secondary', 'Bottle']);

    // Marking done again keeps the original completion time.
    res = await call(uid, 'PUT', `/api/batches/${batchId}/reminders/${later.id}`, { isComplete: true });
    expect(((await res.json()) as { completedAt: string }).completedAt).toBe(done.completedAt);

    res = await call(uid, 'PUT', `/api/batches/${batchId}/reminders/${later.id}`, { isComplete: false });
    const reopened = (await res.json()) as { isComplete: boolean; completedAt: string | null };
    expect(reopened.isComplete).toBe(false);
    expect(reopened.completedAt).toBeNull();

    res = await call(uid, 'DELETE', `/api/batches/${batchId}/reminders/${soon.id}`);
    expect(res.status).toBe(200);
    expect(await countReminders()).toBe(1);
  });

  it('keeps the first completion time when a "done" request races another', async () => {
    const uid = await createUser('owner');
    const batchId = await createBatch(uid);
    const reminder = await addReminder(uid, batchId, 'Rack', new Date(Date.now() + DAY));

    // Another request marks it done and still holds the row lock when the
    // PUT arrives. The PUT has to wait, then must keep that completion time.
    const first = '2020-01-01T00:00:00.000Z';
    const other = await m.pool.connect();
    try {
      await other.query('BEGIN');
      await other.query('UPDATE reminders SET is_complete = true, completed_at = $2 WHERE id = $1', [reminder.id, first]);
      const pending = call(uid, 'PUT', `/api/batches/${batchId}/reminders/${reminder.id}`, { isComplete: true });
      await new Promise((resolve) => setTimeout(resolve, 300));
      await other.query('COMMIT');
      const res = await pending;
      expect(res.status).toBe(200);
      expect(((await res.json()) as { completedAt: string }).completedAt).toBe(first);
    } finally {
      other.release();
    }

    const [row] = await m.db.select().from(m.schema.reminders);
    expect(row.completedAt?.toISOString()).toBe(first);
  });

  it('bulk-creates reminders in order, all or nothing', async () => {
    const uid = await createUser('owner');
    const batchId = await createBatch(uid);
    const items = [
      { message: 'At pitch', remindDate: new Date(Date.now() + DAY).toISOString() },
      { message: '  24 hours  ', remindDate: new Date(Date.now() + 2 * DAY).toISOString() },
      { message: '48 hours', remindDate: new Date(Date.now() + 3 * DAY).toISOString() },
    ];

    let res = await call(uid, 'POST', `/api/batches/${batchId}/reminders/bulk`, { reminders: items });
    expect(res.status).toBe(201);
    const rows = (await res.json()) as { batchId: number; message: string; isComplete: boolean }[];
    expect(rows.map((r) => r.message)).toEqual(['At pitch', '24 hours', '48 hours']);
    expect(rows.every((r) => r.batchId === batchId && !r.isComplete)).toBe(true);
    expect(await countReminders()).toBe(3);

    // One bad item rejects the lot.
    res = await call(uid, 'POST', `/api/batches/${batchId}/reminders/bulk`, {
      reminders: [items[0], { message: ' ', remindDate: items[1].remindDate }],
    });
    expect(res.status).toBe(400);
    expect((await call(uid, 'POST', `/api/batches/${batchId}/reminders/bulk`, { reminders: [] })).status).toBe(400);
    const tooMany = Array.from({ length: 21 }, () => items[0]);
    expect((await call(uid, 'POST', `/api/batches/${batchId}/reminders/bulk`, { reminders: tooMany })).status).toBe(400);
    expect(await countReminders()).toBe(3);
  });

  it('bulk-create returns the saved rows instead of duplicating them on retry', async () => {
    const uid = await createUser('owner');
    const batchId = await createBatch(uid);
    const body = {
      reminders: [
        { message: 'At pitch', remindDate: new Date(Date.now() + DAY).toISOString() },
        { message: '24 hours', remindDate: new Date(Date.now() + 2 * DAY).toISOString() },
      ],
    };
    // A different reminder at the same time stays separate.
    await addReminder(uid, batchId, 'Check gravity', new Date(body.reminders[0].remindDate));

    const ids = async (res: Response) => ((await res.json()) as { id: number }[]).map((r) => r.id);
    const res = await call(uid, 'POST', `/api/batches/${batchId}/reminders/bulk`, body);
    expect(res.status).toBe(201);
    const first = await ids(res);
    expect(await countReminders()).toBe(3);

    // A later retry with one dose already done still matches it.
    await call(uid, 'PUT', `/api/batches/${batchId}/reminders/${first[0]}`, { isComplete: true });
    const again = await call(uid, 'POST', `/api/batches/${batchId}/reminders/bulk`, body);
    expect(await ids(again)).toEqual(first);
    expect(await countReminders()).toBe(3);
  });

  it('bulk-create waits for an overlapping save of the same schedule instead of duplicating it', async () => {
    const uid = await createUser('owner');
    const batchId = await createBatch(uid);
    const remindDate = new Date(Date.now() + DAY).toISOString();
    const body = { reminders: [{ message: 'At pitch', remindDate }] };

    // A first attempt is mid-transaction, as the route runs it (batch row
    // locked, row inserted, not committed) when the retry arrives.
    const other = await m.pool.connect();
    let firstId: number;
    try {
      await other.query('BEGIN');
      await other.query('SELECT id FROM mead_batches WHERE id = $1 FOR NO KEY UPDATE', [batchId]);
      const inserted = await other.query(
        'INSERT INTO reminders (batch_id, message, remind_date) VALUES ($1, $2, $3) RETURNING id',
        [batchId, 'At pitch', remindDate],
      );
      firstId = inserted.rows[0].id;
      const retry = call(uid, 'POST', `/api/batches/${batchId}/reminders/bulk`, body);
      await new Promise((resolve) => setTimeout(resolve, 300));
      await other.query('COMMIT');
      const res = await retry;
      expect(res.status).toBe(201);
      expect(((await res.json()) as { id: number }[]).map((r) => r.id)).toEqual([firstId]);
    } finally {
      other.release();
    }
    expect(await countReminders()).toBe(1);
  });

  it('answers 404, not 500, when the batch is deleted while a reminder is being created', async () => {
    const uid = await createUser('owner');
    const batchId = await createBatch(uid);
    const body = { message: 'Rack', remindDate: new Date(Date.now() + DAY).toISOString() };

    // The batch's deletion is mid-transaction when the create arrives.
    const other = await m.pool.connect();
    try {
      await other.query('BEGIN');
      await other.query('DELETE FROM mead_batches WHERE id = $1', [batchId]);
      const create = call(uid, 'POST', `/api/batches/${batchId}/reminders`, body);
      await new Promise((resolve) => setTimeout(resolve, 300));
      await other.query('COMMIT');
      expect((await create).status).toBe(404);
    } finally {
      other.release();
    }
    expect(await countReminders()).toBe(0);
  });

  it('keeps callers out of other users\' batches when bulk-creating', async () => {
    const owner = await createUser('owner');
    const other = await createUser('other');
    const batchId = await createBatch(owner);
    const body = { reminders: [{ message: 'x', remindDate: new Date().toISOString() }] };
    expect((await call(other, 'POST', `/api/batches/${batchId}/reminders/bulk`, body)).status).toBe(404);
    expect((await call(other, 'POST', '/api/batches/abc/reminders/bulk', body)).status).toBe(404);
    expect(await countReminders()).toBe(0);
  });

  it('rejects an empty message and a bad date', async () => {
    const uid = await createUser('owner');
    const batchId = await createBatch(uid);
    expect((await call(uid, 'POST', `/api/batches/${batchId}/reminders`, { message: '   ', remindDate: new Date().toISOString() })).status).toBe(400);
    expect((await call(uid, 'POST', `/api/batches/${batchId}/reminders`, { message: 'Rack', remindDate: 'next week' })).status).toBe(400);
    const tomorrow = new Date(Date.now() + DAY).toISOString();
    expect((await call(uid, 'POST', `/api/batches/${batchId}/reminders`, { message: 'Ra\u0000ck', remindDate: tomorrow })).status).toBe(400);
    expect((await call(uid, 'POST', `/api/batches/${batchId}/reminders/bulk`, { reminders: [{ message: 'Ra\u0000ck', remindDate: tomorrow }] })).status).toBe(400);
    const existing = await addReminder(uid, batchId, 'Rack', new Date(Date.now() + DAY));
    // Each matches the ISO pattern: not a real offset; year 0; year 10000 in UTC.
    for (const bad of ['2026-01-01T00:00:00+99:99', '0000-01-01T00:00:00Z', '9999-12-31T23:00:00-02:00']) {
      expect((await call(uid, 'POST', `/api/batches/${batchId}/reminders`, { message: 'Rack', remindDate: bad })).status).toBe(400);
      expect((await call(uid, 'POST', `/api/batches/${batchId}/reminders/bulk`, { reminders: [{ message: 'Rack', remindDate: bad }] })).status).toBe(400);
      expect((await call(uid, 'PUT', `/api/batches/${batchId}/reminders/${existing.id}`, { remindDate: bad })).status).toBe(400);
    }
    expect((await call(uid, 'PUT', `/api/batches/${batchId}/reminders/${existing.id}`, { message: 'Ra\u0000ck' })).status).toBe(400);
    await m.db.delete(m.schema.reminders);
    expect(await countReminders()).toBe(0);
  });

  it('keeps callers out of other users\' batches and reminders', async () => {
    const owner = await createUser('owner');
    const other = await createUser('other');
    const batchId = await createBatch(owner);
    const otherBatchId = await createBatch(other);
    const reminder = await addReminder(owner, batchId, 'Rack', new Date(Date.now() + DAY));

    expect((await call(other, 'GET', `/api/batches/${batchId}/reminders`)).status).toBe(404);
    expect((await call(other, 'POST', `/api/batches/${batchId}/reminders`, { message: 'x', remindDate: new Date().toISOString() })).status).toBe(404);
    expect((await call(other, 'PUT', `/api/batches/${batchId}/reminders/${reminder.id}`, { isComplete: true })).status).toBe(404);
    expect((await call(other, 'DELETE', `/api/batches/${batchId}/reminders/${reminder.id}`)).status).toBe(404);
    // Their own batch id with someone else's reminder id doesn't reach it either.
    expect((await call(other, 'PUT', `/api/batches/${otherBatchId}/reminders/${reminder.id}`, { isComplete: true })).status).toBe(404);
    expect((await call(other, 'DELETE', `/api/batches/${otherBatchId}/reminders/${reminder.id}`)).status).toBe(404);

    const [row] = await m.db.select().from(m.schema.reminders);
    expect(row.isComplete).toBe(false);
    expect(await countReminders()).toBe(1);
  });

  it('answers 404 rather than 500 for malformed ids', async () => {
    const uid = await createUser('owner');
    const batchId = await createBatch(uid);
    expect((await call(uid, 'GET', '/api/batches/abc/reminders')).status).toBe(404);
    expect((await call(uid, 'GET', '/api/batches/99999999999/reminders')).status).toBe(404);
    expect((await call(uid, 'PUT', `/api/batches/${batchId}/reminders/abc`, { isComplete: true })).status).toBe(404);
    expect((await call(uid, 'DELETE', `/api/batches/${batchId}/reminders/99999999999`)).status).toBe(404);
  });

  it('deletes reminders with their batch', async () => {
    const uid = await createUser('owner');
    const batchId = await createBatch(uid);
    await addReminder(uid, batchId, 'Rack', new Date(Date.now() + DAY));
    await m.db.delete(m.schema.meadBatches).where(m.orm.eq(m.schema.meadBatches.id, batchId));
    expect(await countReminders()).toBe(0);
  });

  // --- upcoming ---

  it('lists the caller\'s open reminders that are overdue or due soon', async () => {
    const uid = await createUser('owner');
    const other = await createUser('other');
    const a = await createBatch(uid, 'Traditional');
    const b = await createBatch(uid, 'Cyser');
    const theirs = await createBatch(other, 'Not mine');

    await addReminder(uid, a, 'Overdue', new Date(Date.now() - 2 * DAY));
    await addReminder(uid, b, 'In three days', new Date(Date.now() + 3 * DAY));
    await addReminder(uid, a, 'In a month', new Date(Date.now() + 30 * DAY));
    const done = await addReminder(uid, b, 'Done', new Date(Date.now() + DAY));
    await call(uid, 'PUT', `/api/batches/${b}/reminders/${done.id}`, { isComplete: true });
    await addReminder(other, theirs, 'Someone else', new Date(Date.now() + DAY));

    let res = await call(uid, 'GET', '/api/reminders/upcoming');
    expect(res.status).toBe(200);
    const week = (await res.json()) as { message: string; batchName: string; isOverdue: boolean }[];
    expect(week.map((r) => [r.message, r.batchName, r.isOverdue])).toEqual([
      ['Overdue', 'Traditional', true],
      ['In three days', 'Cyser', false],
    ]);

    res = await call(uid, 'GET', '/api/reminders/upcoming?days=60');
    expect(((await res.json()) as { message: string }[]).map((r) => r.message)).toEqual(['Overdue', 'In three days', 'In a month']);

    expect((await call(uid, 'GET', '/api/reminders/upcoming?days=-1')).status).toBe(400);
  });
});
