import { Hono } from 'hono';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Variables } from '../types.js';

const account = vi.hoisted(() => ({ disabled: false, emailVerified: true }));
vi.mock('../firebaseAdmin.js', () => ({
  admin: {
    auth: () => ({
      getUser: async (uid: string) => ({ uid, email: 'brewer@example.test', displayName: 'Ada Brewer Lovelace', ...account }),
    }),
  },
}));

const { mcpAuthRouter } = await import('./workosConnect.js');

const ISSUER = 'https://auth.example.test';

function makeApp(fetchImpl: typeof fetch) {
  // withAuth stands in front of this router in app.ts; here a stub sets the user.
  const app = new Hono<{ Variables: Variables }>();
  app.use('*', async (c, next) => {
    c.set('user', { id: 'uid-1', email: 'brewer@example.test' });
    await next();
  });
  app.route('/api/mcp-auth', mcpAuthRouter(fetchImpl));
  return app;
}

function complete(app: Hono<any>, body: unknown = { externalAuthId: 'ext_123' }) {
  return app.request('/api/mcp-auth/complete', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function workosReplies(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));
}

describe('POST /api/mcp-auth/complete', () => {
  beforeEach(() => {
    vi.stubEnv('WORKOS_API_KEY', 'offline_fixture');
    vi.stubEnv('MCP_AUTH_ISSUER', ISSUER);
    Object.assign(account, { disabled: false, emailVerified: true });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('tells AuthKit who the user is and returns its redirect', async () => {
    const fetchImpl = workosReplies(200, { redirect_uri: `${ISSUER}/oauth2/consent?x=1` });
    const res = await complete(makeApp(fetchImpl as unknown as typeof fetch));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ redirectUri: `${ISSUER}/oauth2/consent?x=1` });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.workos.com/authkit/oauth2/complete');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer offline_fixture');
    expect(JSON.parse(String(init.body))).toEqual({
      external_auth_id: 'ext_123',
      user: { id: 'uid-1', email: 'brewer@example.test', first_name: 'Ada', last_name: 'Brewer Lovelace' },
    });
  });

  it("goes by the account as it is now, not as the ID token remembers it", async () => {
    const workos = workosReplies(200, { redirect_uri: `${ISSUER}/consent` });
    account.disabled = true;
    expect((await complete(makeApp(workos as unknown as typeof fetch))).status).toBe(403);
    Object.assign(account, { disabled: false, emailVerified: false });
    expect((await complete(makeApp(workos as unknown as typeof fetch))).status).toBe(403);
    expect(workos).not.toHaveBeenCalled();
  });

  it('refuses to send the browser anywhere but AuthKit', async () => {
    const res = await complete(makeApp(workosReplies(200, { redirect_uri: 'https://evil.example.test/' }) as unknown as typeof fetch));
    expect(res.status).toBe(502);
  });

  it('reports an expired connection request', async () => {
    const res = await complete(makeApp(workosReplies(400, { error: 'invalid' }) as unknown as typeof fetch));
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toMatch(/expired/);
  });

  it('asks for a retry, not a fresh start, when WorkOS is overloaded or down', async () => {
    for (const status of [429, 500, 503]) {
      const res = await complete(makeApp(workosReplies(status, { error: 'busy' }) as unknown as typeof fetch));
      expect(res.status).toBe(503);
      expect(((await res.json()) as { error: string }).error).not.toMatch(/expired/);
    }
  });

  it('answers 502 when WorkOS is unreachable', async () => {
    const res = await complete(makeApp((async () => { throw new Error('ECONNRESET'); }) as unknown as typeof fetch));
    expect(res.status).toBe(502);
  });

  it('answers 503 until it is configured', async () => {
    vi.stubEnv('WORKOS_API_KEY', '');
    const fetchImpl = workosReplies(200, {});
    const res = await complete(makeApp(fetchImpl as unknown as typeof fetch));
    expect(res.status).toBe(503);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('requires an externalAuthId', async () => {
    const res = await complete(makeApp(workosReplies(200, {}) as unknown as typeof fetch), {});
    expect(res.status).toBe(400);
  });
});
