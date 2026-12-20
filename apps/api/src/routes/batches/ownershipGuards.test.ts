import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Route-level checks for the guards that keep users to their own batches and
// uploads. The database is a stub: each test sets what a select resolves to
// and asserts nothing was written. findFirst renders the route's real WHERE
// clause and only returns the seeded batch if that clause would match it, so
// dropping the owner predicate from a route fails these tests.

process.env.STRIPE_SECRET_KEY ??= 'offline_fixture';

const UID = 'caller-uid';
const OTHER_UID = 'other-uid';
const BUCKET = 'example-journal.firebasestorage.app';
const storageUrl = (path: string) =>
  `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(path)}?alt=media&token=t`;

const state = vi.hoisted(() => ({
  selectResults: [] as unknown[][],
  batch: undefined as { id: number; userId: string } | undefined,
  writes: [] as string[],
}));

vi.mock('../../firebaseAdmin.js', () => ({
  admin: {
    auth: () => ({
      verifyIdToken: async () => ({ uid: 'caller-uid', email: 'c@example.test', email_verified: true }),
    }),
  },
}));

vi.mock('../../drizzleClient.js', async () => {
  const { PgDialect } = await import('drizzle-orm/pg-core');
  const dialect = new PgDialect();
  // Whether the seeded batch satisfies the query's id and user_id conditions.
  const matchesSeededBatch = (where: unknown): boolean => {
    const row = state.batch;
    if (!row || !where) return false;
    const { sql, params } = dialect.sqlToQuery(where as Parameters<typeof dialect.sqlToQuery>[0]);
    if (/"id"\s*=/.test(sql) && !params.includes(row.id)) return false;
    if (/"user_id"\s*=/.test(sql) && !params.includes(row.userId)) return false;
    return true;
  };
  // A chainable query builder whose await resolves to the next queued select result.
  const chain = (resolve: () => unknown): any => {
    const target: any = {
      then: (onOk: (v: unknown) => unknown, onErr?: (e: unknown) => unknown) =>
        Promise.resolve(resolve()).then(onOk, onErr),
    };
    return new Proxy(target, {
      get: (t, prop) => (prop in t ? t[prop] : () => chain(resolve)),
    });
  };
  const write = (kind: string) => () => {
    state.writes.push(kind);
    return chain(() => [{}]);
  };
  const db = {
    select: () => chain(() => state.selectResults.shift() ?? []),
    insert: write('insert'),
    update: write('update'),
    delete: write('delete'),
    query: new Proxy({}, {
      get: () => ({
        findFirst: async (opts?: { where?: unknown }) => (matchesSeededBatch(opts?.where) ? state.batch : undefined),
        findMany: async () => [],
      }),
    }),
  };
  return { db, pool: {} };
});

let app: typeof import('../../app.js')['app'];

beforeAll(async () => {
  // Pin the upload bucket so a developer's FIREBASE_STORAGE_BUCKET can't change results.
  vi.stubEnv('FIREBASE_STORAGE_BUCKET', BUCKET);
  app = (await import('../../app.js')).app;
});

afterAll(() => {
  vi.unstubAllEnvs();
});

const caller = { id: UID, email: 'c@example.test' };

beforeEach(() => {
  // First select of every request is withAuth loading the caller.
  state.selectResults = [[caller]];
  state.batch = undefined;
  state.writes = [];
});

const send = (method: string, path: string, body: unknown) =>
  app.request(path, {
    method,
    headers: { Authorization: 'Bearer test', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('tasting notes', () => {
  it('refuses to add a note to a batch the caller does not own', async () => {
    state.batch = { id: 42, userId: OTHER_UID };
    const res = await send('POST', '/api/batches/42/tasting-notes', {
      rating: 5,
      notes: 'hi',
      date: new Date().toISOString(),
    });
    expect(res.status).toBe(404);
    expect(state.writes).toEqual([]);
  });

  it('adds a note to the caller\'s own batch', async () => {
    state.batch = { id: 42, userId: UID };
    const res = await send('POST', '/api/batches/42/tasting-notes', {
      rating: 5,
      date: new Date().toISOString(),
    });
    expect(res.status).toBe(201);
    expect(state.writes).toEqual(['insert']);
  });
});

describe('batch labelUrl', () => {
  const batch = { name: 'Test', gallons: 1, startDate: new Date().toISOString() };

  it('rejects a non-Firebase URL', async () => {
    const res = await send('POST', '/api/batches', { ...batch, labelUrl: 'http://127.0.0.1:5432/' });
    expect(res.status).toBe(400);
    expect(state.writes).toEqual([]);
  });

  it('rejects another user\'s upload', async () => {
    const res = await send('POST', '/api/batches', {
      ...batch,
      labelUrl: storageUrl(`user_uploads/${OTHER_UID}/labels/1-a.png`),
    });
    expect(res.status).toBe(400);
    expect(state.writes).toEqual([]);
  });

  it('rejects another user\'s upload on update', async () => {
    state.selectResults.push([{ id: 7, userId: UID }]);
    const res = await send('PUT', '/api/batches/7', {
      labelUrl: storageUrl(`user_uploads/${OTHER_UID}/labels/1-a.png`),
    });
    expect(res.status).toBe(400);
    expect(state.writes).toEqual([]);
  });

  it('accepts the caller\'s own upload', async () => {
    const res = await send('POST', '/api/batches', {
      ...batch,
      labelUrl: storageUrl(`user_uploads/${UID}/labels/1-a.png`),
    });
    expect(res.status).toBe(200);
    expect(state.writes).toEqual(['insert']);
  });

  it('names batches whose stored labelUrl cannot be printed, and fetches nothing', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    state.selectResults.push([
      { id: 7, name: 'Old', labelUrl: 'http://169.254.169.254/latest', userId: UID },
      { id: 9, name: 'Foreign', labelUrl: storageUrl(`user_uploads/${OTHER_UID}/labels/1-a.png`), userId: UID },
      { id: 8, name: 'New', labelUrl: storageUrl(`user_uploads/${UID}/labels/1-a.png`), userId: UID },
    ]);
    const res = await send('POST', '/api/batches/labels-pdf', [
      { batchId: 7, count: 1 },
      { batchId: 8, count: 1 },
      { batchId: 9, count: 1 },
    ]);
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.batchIds).toEqual([7, 9]);
    expect(body.error).toContain('"Old"');
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

describe('batch photos', () => {
  it('rejects a non-Firebase URL', async () => {
    state.batch = { id: 42, userId: UID };
    const res = await send('POST', '/api/batches/42/photos', { url: 'https://tracker.example/pixel.gif' });
    expect(res.status).toBe(400);
    expect(state.writes).toEqual([]);
  });

  it('rejects another user\'s upload', async () => {
    state.batch = { id: 42, userId: UID };
    const res = await send('POST', '/api/batches/42/photos', {
      url: storageUrl(`user_uploads/${OTHER_UID}/1-photo.jpg`),
    });
    expect(res.status).toBe(400);
    expect(state.writes).toEqual([]);
  });

  it('still lets a legacy photo\'s caption be edited', async () => {
    state.batch = { id: 42, userId: UID };
    const res = await send('PATCH', '/api/batches/42/photos/5', {
      url: 'https://legacy.example/photo.jpg',
      caption: 'new caption',
    });
    expect(res.status).toBe(200);
    expect(state.writes).toEqual(['update']);
  });

  it('accepts the caller\'s own upload', async () => {
    state.batch = { id: 42, userId: UID };
    const res = await send('POST', '/api/batches/42/photos', {
      url: storageUrl(`user_uploads/${UID}/1-photo.jpg`),
    });
    expect(res.status).toBe(200);
    expect(state.writes).toEqual(['insert']);
  });
});
