import { Hono } from 'hono';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair, type KeyLike } from 'jose';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../firebaseAdmin.js', () => ({
  admin: { auth: () => ({ verifyIdToken: async () => { throw new Error('not in tests'); } }) },
}));
vi.mock('../drizzleClient.js', () => ({ db: {} }));

const { McpAccessDenied, makeTokenVerifier, makeUserLimiter, registerMcpOAuthRoute } = await import('./oauth.js');
type McpOAuthConfig = import('./oauth.js').McpOAuthConfig;
type McpCaller = import('./oauth.js').McpCaller;

const CONFIG: McpOAuthConfig = {
  resourceUrl: new URL('https://mcp.example.test/mcp'),
  issuer: 'https://auth.example.test',
  uidClaim: 'firebase_uid',
};
const PRM_URL = 'https://mcp.example.test/.well-known/oauth-protected-resource/mcp';

let privateKey: KeyLike;
let otherKey: KeyLike;
let jwks: ReturnType<typeof createLocalJWKSet>;

beforeAll(async () => {
  const pair = await generateKeyPair('RS256');
  privateKey = pair.privateKey;
  otherKey = (await generateKeyPair('RS256')).privateKey;
  jwks = createLocalJWKSet({ keys: [{ ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256' }] });
});

function token(claims: Record<string, unknown> = {}, opts: { key?: KeyLike; audience?: string; issuer?: string; exp?: string } = {}) {
  return new SignJWT({ sid: 'consent-1', iat: Math.floor(Date.now() / 1000), firebase_uid: 'uid-1', client_id: 'https://claude.ai/oauth/client.json', ...claims })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(opts.issuer ?? CONFIG.issuer)
    .setAudience(opts.audience ?? CONFIG.resourceUrl.href)
    .setExpirationTime(opts.exp ?? '10m')
    .sign(opts.key ?? privateKey);
}

function makeApp(overrides: { resolveUser?: (uid: string) => Promise<{ id: string; email: string }>; allow?: (id: string, now?: number, cost?: number) => boolean } = {}) {
  const calls: McpCaller[] = [];
  const app = new Hono();
  registerMcpOAuthRoute(
    app,
    CONFIG,
    async (_request, caller) => {
      calls.push(caller);
      return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } });
    },
    {
      verifier: makeTokenVerifier(CONFIG, jwks),
      resolveUser: overrides.resolveUser ?? (async uid => ({ id: uid, email: `${uid}@example.test` })),
      authServerMetadata: async () => ({ issuer: CONFIG.issuer, authorization_endpoint: `${CONFIG.issuer}/oauth2/authorize`, token_endpoint: `${CONFIG.issuer}/oauth2/token`, response_types_supported: ['code'] }),
      allow: overrides.allow,
    }
  );
  return { app, calls };
}

function post(app: Hono, headers: Record<string, string> = {}) {
  return app.request('https://mcp.example.test/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  });
}

describe('MCP OAuth door', () => {
  it('bounds discovery, retries after failure and keeps metadata local to each connector', async () => {
    const metadata = (issuer: string) => Response.json({
      issuer, authorization_endpoint: issuer + '/authorize', token_endpoint: issuer + '/token',
      response_types_supported: ['code'],
    });
    const other = 'https://second.example.test';
    const fetcher = vi.fn<typeof fetch>()
      .mockRejectedValueOnce(new Error('private provider response'))
      .mockResolvedValueOnce(metadata(CONFIG.issuer))
      .mockResolvedValueOnce(metadata(other));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', fetcher);
    try {
      const app = new Hono();
      const second = new Hono();
      registerMcpOAuthRoute(app, CONFIG, async () => new Response());
      registerMcpOAuthRoute(second, { ...CONFIG, issuer: other }, async () => new Response());
      const url = 'https://mcp.example.test/.well-known/oauth-authorization-server';
      expect((await app.request(url)).status).toBe(503);
      expect(log.mock.calls).toEqual([['[MCP] AuthKit metadata unavailable']]);
      const replies = await Promise.all([app.request(url), app.request(url)]);
      for (const res of replies) expect(await res.json()).toMatchObject({ issuer: CONFIG.issuer });
      expect(await (await second.request(url)).json()).toMatchObject({ issuer: other });
      expect(fetcher).toHaveBeenCalledTimes(3);
      for (const [, options] of fetcher.mock.calls) expect(options?.signal).toBeInstanceOf(AbortSignal);
    } finally {
      vi.unstubAllGlobals();
      log.mockRestore();
    }
  });

  it('challenges a tokenless call with the metadata pointer', async () => {
    const { app, calls } = makeApp();
    const res = await post(app);
    expect(res.status).toBe(401);
    expect(res.headers.get('www-authenticate')).toContain(`resource_metadata="${PRM_URL}"`);
    expect(calls).toHaveLength(0);
  });

  it('serves the protected-resource document naming AuthKit', async () => {
    const { app } = makeApp();
    for (const path of ['/.well-known/oauth-protected-resource/mcp', '/.well-known/oauth-protected-resource']) {
      const res = await app.request(`https://mcp.example.test${path}`);
      expect(res.status).toBe(200);
      const body = (await res.json()) as { resource: string; authorization_servers: string[] };
      expect(body.resource).toBe(CONFIG.resourceUrl.href);
      expect(body.authorization_servers).toEqual([CONFIG.issuer]);
    }
  });

  it('passes the authorization-server document through', async () => {
    const { app } = makeApp();
    const res = await app.request('https://mcp.example.test/.well-known/oauth-authorization-server');
    expect(res.status).toBe(200);
    expect(((await res.json()) as { issuer: string }).issuer).toBe(CONFIG.issuer);
  });

  it('serves a valid token as its Firebase user, through its AI app', async () => {
    const { app, calls } = makeApp();
    const res = await post(app, { authorization: `Bearer ${await token()}` });
    expect(res.status).toBe(200);
    expect(calls).toEqual([{ user: { id: 'uid-1', email: 'uid-1@example.test' }, oauthClientId: 'https://claude.ai/oauth/client.json' }]);
  });

  it.each([
    ['signed by another key', () => token({}, { key: otherKey })],
    ['for another resource', () => token({}, { audience: 'https://elsewhere.example.test/mcp' })],
    ['whose audience is a bare client id', () => token({}, { audience: 'client_01ABC' })],
    ['from another issuer', () => token({}, { issuer: 'https://evil.example.test' })],
    ['expired', () => token({}, { exp: '-1m' })],
    ['without a consent id', () => token({ sid: undefined })],
    ['without an issue time', () => token({ iat: undefined })],
    ['without a uid claim', () => token({ firebase_uid: undefined })],
  ])('refuses a token %s, with the challenge', async (_label, make) => {
    const { app, calls } = makeApp();
    const res = await post(app, { authorization: `Bearer ${await make()}` });
    expect(res.status).toBe(401);
    expect(res.headers.get('www-authenticate')).toContain('invalid_token');
    expect(res.headers.get('www-authenticate')).toContain(`resource_metadata="${PRM_URL}"`);
    expect(calls).toHaveLength(0);
  });

  it('answers 403 when the account may not act now', async () => {
    const { app, calls } = makeApp({
      resolveUser: async () => {
        throw new McpAccessDenied('This Batch Journal account is disabled.');
      },
    });
    const res = await post(app, { authorization: `Bearer ${await token()}` });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'This Batch Journal account is disabled.' });
    expect(calls).toHaveLength(0);
  });

  it('answers 503, not 401, when the account lookup fails', async () => {
    const { app } = makeApp({
      resolveUser: async () => {
        throw new Error('database down');
      },
    });
    const res = await post(app, { authorization: `Bearer ${await token()}` });
    expect(res.status).toBe(503);
  });

  it('answers 429 past the per-user limit', async () => {
    const { app, calls } = makeApp({ allow: makeUserLimiter(2, 60_000) });
    const bearer = { authorization: `Bearer ${await token()}` };
    expect((await post(app, bearer)).status).toBe(200);
    expect((await post(app, bearer)).status).toBe(200);
    expect((await post(app, bearer)).status).toBe(429);
    expect(calls).toHaveLength(2);
  });

  it('refuses an oversized body before parsing or charging it', async () => {
    const { app, calls } = makeApp();
    const huge = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: { pad: 'x'.repeat(5 * 1024 * 1024) } });
    const res = await app.request('https://mcp.example.test/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${await token()}` },
      body: huge,
    });
    expect(res.status).toBe(413);
    expect(calls).toHaveLength(0);
  });

  it('refuses a caller past the limit before looking up the account', async () => {
    const resolveUser = vi.fn(async (uid: string) => ({ id: uid, email: null }) as never);
    const { app } = makeApp({ allow: () => false, resolveUser });
    expect((await post(app, { authorization: `Bearer ${await token()}` })).status).toBe(429);
    expect(resolveUser).not.toHaveBeenCalled();
  });

  it('charges each message of a batched request against the limit', async () => {
    const { app, calls } = makeApp({ allow: makeUserLimiter(2, 60_000) });
    const res = await app.request('https://mcp.example.test/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${await token()}` },
      body: JSON.stringify([1, 2, 3].map(id => ({ jsonrpc: '2.0', id, method: 'tools/list' }))),
    });
    expect(res.status).toBe(429);
    expect(calls).toHaveLength(0);
  });
});

describe('makeUserLimiter', () => {
  it('counts each user separately and resets after the window', () => {
    const allow = makeUserLimiter(1, 1000);
    expect(allow('a', 0)).toBe(true);
    expect(allow('a', 10)).toBe(false);
    expect(allow('b', 10)).toBe(true);
    expect(allow('a', 1000)).toBe(true);
  });
});
