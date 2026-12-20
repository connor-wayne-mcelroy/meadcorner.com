import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const UID = 'caller-uid';

const state = vi.hoisted(() => ({
  selectResults: [] as unknown[][],
  writes: [] as string[],
}));

const network = vi.fn(() => {
  throw new Error('Unexpected external request');
});

vi.mock('../utils/pdfGenerator.js', () => ({ generateTagsPDF: async () => Buffer.from('%PDF') }));
vi.mock('../utils/labelSheetPdfGenerator.js', () => ({ generateBatchLabelsPDF: async () => Buffer.from('%PDF') }));

vi.mock('../firebaseAdmin.js', () => ({
  admin: {
    auth: () => ({
      verifyIdToken: async () => ({ uid: 'caller-uid', email: 'c@example.test', email_verified: true }),
    }),
  },
}));

vi.mock('../drizzleClient.js', () => {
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
    return chain(() => [{ id: 1, userId: 'caller-uid', token: 't', createdAt: new Date() }]);
  };
  const db = {
    select: () => chain(() => state.selectResults.shift() ?? []),
    insert: write('insert'),
    update: write('update'),
    delete: write('delete'),
    query: new Proxy({}, { get: () => ({ findFirst: async () => undefined, findMany: async () => [] }) }),
  };
  return { db, pool: {} };
});

let app: typeof import('../app.js')['app'];

beforeAll(async () => {
  app = (await import('../app.js')).app;
});

beforeEach(() => {
  network.mockClear();
  vi.stubGlobal('fetch', network);
  // First select of every request is withAuth loading the caller.
  state.selectResults = [[{ id: UID, email: 'c@example.test' }]];
  state.writes = [];
});

afterEach(() => vi.unstubAllGlobals());

const send = (method: string, path: string, body?: unknown) =>
  app.request(path, {
    method,
    headers: { Authorization: 'Bearer test', 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

describe.each([
  ['POST', '/api/tags/create', {}, 201],
  ['GET', '/api/tags/pdf', undefined, 404], // No tags yet
  ['POST', '/api/batches/labels-pdf', [{ batchId: 1, count: 1 }], 400],
] as const)('%s %s', (method, path, body, status) => {
  it('works without billing and still checks authentication', async () => {
    expect((await app.request(path, { method })).status).toBe(401);
    expect((await send(method, path, body)).status).toBe(status);
    expect(network).not.toHaveBeenCalled();
  });
});

it.each(['/api/stripe/create-checkout-session', '/api/stripe/create-payment-intent', '/api/promo/redeem'])(
  'retires %s for older clients', async (path) => {
    expect((await send('POST', path, {})).status).toBe(410);
    expect(state.writes).toEqual([]);
  },
);

it('prints existing tags and owned labels without billing', async () => {
  vi.stubEnv('FIREBASE_STORAGE_BUCKET', 'test-bucket');
  try {
    state.selectResults.push([{ id: 1, token: 'test' }], [{ id: UID, email: 'c@example.test' }], [{
      id: 1, name: 'Test', userId: UID,
      labelUrl: 'https://firebasestorage.googleapis.com/v0/b/test-bucket/o/user_uploads%2Fcaller-uid%2Flabels%2Fone.png?alt=media',
    }]);
    const tags = await send('GET', '/api/tags/pdf');
    const labels = await send('POST', '/api/batches/labels-pdf', [{ batchId: 1, count: 1 }]);
    for (const response of [tags, labels]) {
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('application/pdf');
    }
    expect(network).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllEnvs();
  }
});

it('rejects invalid tag sheet part numbers', async () => {
  expect((await send('GET', '/api/tags/pdf?part=0')).status).toBe(400);
});

it('rejects oversized tag sheets before PDF generation', async () => {
  state.selectResults.push(Array.from({ length: 201 }, (_, id) => ({ id })));
  const res = await send('GET', '/api/tags/pdf');
  expect(res.status).toBe(422);
  expect(await res.json()).toMatchObject({ error: expect.stringContaining('200') });
});

describe('routes that stay free', () => {
  it('lists tags without external requests', async () => {
    const res = await send('GET', '/api/tags');
    expect(res.status).toBe(200);
    expect(network).not.toHaveBeenCalled();
  });

  it('assigns an existing tag without external requests', async () => {
    const res = await send('POST', '/api/tags/assign', { token: 'a'.repeat(32), batchId: 1 });
    expect(res.status).not.toBe(403);
    expect(network).not.toHaveBeenCalled();
  });

  it('adds a batch photo without external requests (OD-3)', async () => {
    const res = await send('POST', '/api/batches/1/photos', { url: 'https://example.test/x.jpg' });
    expect(res.status).not.toBe(403);
    expect(network).not.toHaveBeenCalled();
  });
});
