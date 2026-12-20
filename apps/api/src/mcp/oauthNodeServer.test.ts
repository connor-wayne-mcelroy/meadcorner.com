import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../firebaseAdmin.js', () => ({
  admin: { auth: () => ({ verifyIdToken: async () => { throw new Error('not in tests'); } }) },
}));
vi.mock('../drizzleClient.js', () => ({ db: {} }));

const { makeTokenVerifier, registerMcpOAuthRoute } = await import('./oauth.js');
type McpOAuthConfig = import('./oauth.js').McpOAuthConfig;

/**
 * The door through the real @hono/node-server, as production runs it. In its own file
 * because starting the server replaces the global Response for the rest of the process:
 * in Data Studio, that replacement hid the WWW-Authenticate challenge in production while
 * app.request tests (no server) passed.
 */
const CONFIG: McpOAuthConfig = {
  resourceUrl: new URL('https://mcp.example.test/mcp'),
  issuer: 'https://auth.example.test',
  uidClaim: 'firebase_uid',
};
const PRM_URL = 'https://mcp.example.test/.well-known/oauth-protected-resource/mcp';

let server: ReturnType<typeof serve>;
let base: string;
let wrongKeyToken: string;

beforeAll(async () => {
  const pair = await generateKeyPair('RS256');
  const jwks = createLocalJWKSet({ keys: [{ ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256' }] });
  const other = await generateKeyPair('RS256');
  wrongKeyToken = await new SignJWT({ firebase_uid: 'uid-1' })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(CONFIG.issuer)
    .setAudience(CONFIG.resourceUrl.href)
    .setExpirationTime('10m')
    .sign(other.privateKey);

  const app = new Hono();
  registerMcpOAuthRoute(app, CONFIG, async () => new Response('{}'), {
    verifier: makeTokenVerifier(CONFIG, jwks),
    resolveUser: async uid => ({ id: uid, email: null }),
    authServerMetadata: async () => ({ issuer: CONFIG.issuer }) as never,
  });
  server = serve({ fetch: app.fetch, port: 0 });
  if (!server.listening) await once(server, 'listening');
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server?.close();
});

function post(headers: Record<string, string> = {}) {
  return fetch(`${base}/mcp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  });
}

describe('MCP OAuth door under @hono/node-server', () => {
  it('challenges a tokenless call with the metadata pointer', async () => {
    const res = await post();
    expect(res.status).toBe(401);
    expect(res.headers.get('www-authenticate')).toContain(`resource_metadata="${PRM_URL}"`);
  });

  it('challenges a bad token the same way, naming invalid_token', async () => {
    const res = await post({ authorization: `Bearer ${wrongKeyToken}` });
    expect(res.status).toBe(401);
    const challenge = res.headers.get('www-authenticate') ?? '';
    expect(challenge).toContain('invalid_token');
    expect(challenge).toContain(`resource_metadata="${PRM_URL}"`);
  });
});
