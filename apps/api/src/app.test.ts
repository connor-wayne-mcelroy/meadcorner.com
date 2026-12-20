import { beforeAll, describe, expect, it, vi } from 'vitest';

// Middleware-order checks that need no database: hooks are reachable without
// Firebase auth, and the hydrometer management API is not. Requests here are
// rejected before any query runs.

process.env.STRIPE_SECRET_KEY ??= 'offline_fixture';

vi.mock('./firebaseAdmin.js', () => ({
  admin: { auth: () => ({ verifyIdToken: async () => { throw new Error('not in tests'); } }) },
}));

// The public units read is the only route these tests let reach the database.
const STUB_UNITS = [{ id: 1, key: 'gallons', name: 'Gallons', abbreviation: 'gal' }];
vi.mock('./drizzleClient.js', () => ({
  db: { select: () => ({ from: () => ({ orderBy: async () => STUB_UNITS }) }) },
  pool: { on: () => {} },
}));

let app: typeof import('./app.js')['app'];

beforeAll(async () => {
  app = (await import('./app.js')).app;
});

describe('app routing', () => {
  it('requires auth for /api/hydrometers', async () => {
    const res = await app.request('/api/hydrometers');
    expect(res.status).toBe(401);
  });

  it('requires auth for batch hydrometer readings', async () => {
    const res = await app.request('/api/batches/1/hydrometer-readings');
    expect(res.status).toBe(401);
  });

  it('requires auth for the batch hydrometer journal', async () => {
    const res = await app.request('/api/batches/1/hydrometer-journal');
    expect(res.status).toBe(401);
  });

  it('reaches the hooks router without auth: malformed tokens are 404, not 401', async () => {
    const res = await app.request('/hooks/tilt/not-a-token', { method: 'POST', body: '{}' });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Not found' });
  });

  it('only serves known brands', async () => {
    const res = await app.request(`/hooks/plaato/${'a'.repeat(32)}`, { method: 'POST', body: '{}' });
    expect(res.status).toBe(404);
  });

  it('rejects oversized bodies before touching the database', async () => {
    const res = await app.request(`/hooks/rapt/${'a'.repeat(32)}`, {
      method: 'POST',
      headers: { 'Content-Length': String(9 * 1024) },
      body: 'x'.repeat(9 * 1024),
    });
    expect(res.status).toBe(413);
  });

  it('does not apply CORS to hooks', async () => {
    const res = await app.request('/hooks/tilt/not-a-token', {
      method: 'POST',
      headers: { Origin: 'https://example.com' },
      body: '{}',
    });
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('caps /api request bodies before auth', async () => {
    const size = 1024 * 1024 + 1;
    const res = await app.request('/api/batches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': String(size) },
      body: 'x'.repeat(size),
    });
    expect(res.status).toBe(413);
  });

  it.each([
    ['production', 'https://www.journal.example.test', true],
    ['production', 'https://preview.journal.example.test', false],
    ['staging', 'https://preview.journal.example.test', true],
    ['staging', 'https://www.journal.example.test', false],
  ] as const)('checks %s preflight for %s', async (environment, origin, allowed) => {
    vi.stubEnv('RAILWAY_ENVIRONMENT_NAME', environment);
    try {
      const res = await app.request('/api/batches', {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'x-evil, authorization',
        },
      });
      expect(res.headers.get('access-control-allow-origin')).toBe(allowed ? origin : null);
      expect(res.headers.get('access-control-allow-headers')).toBe('Authorization,Content-Type');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('serves the units list without auth', async () => {
    const res = await app.request('/api/units');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(STUB_UNITS);
  });

  it.each([
    ['POST', '/api/units'],
    ['PUT', '/api/units/1'],
    ['DELETE', '/api/units/1'],
    ['GET', '/api/units/1'],
    ['GET', '/api/batches'],
  ])('still requires auth for %s %s', async (method, path) => {
    const res = await app.request(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify({ name: 'x', abbreviation: 'x' }),
    });
    expect(res.status).toBe(401);
  });
});
