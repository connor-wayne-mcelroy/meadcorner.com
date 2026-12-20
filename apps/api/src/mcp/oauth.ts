import { createHash } from 'node:crypto';
import type { Context, Hono } from 'hono';
import { createRemoteJWKSet, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from 'jose';
import {
  OAuthError,
  OAuthErrorCode,
  bearerAuthChallengeResponse,
  buildOAuthProtectedResourceMetadata,
  getOAuthProtectedResourceMetadataUrl,
  oauthMetadataResponse,
  verifyBearerToken,
  type AuthInfo,
  type AuthMetadataOptions,
  type OAuthMetadata,
  type OAuthTokenVerifier,
} from '@modelcontextprotocol/server';
import { and, eq } from 'drizzle-orm';
import { mcpConsents } from '../db/schema.js';
import { db } from '../drizzleClient.js';
import { admin } from '../firebaseAdmin.js';
import { findOrCreateUser } from '../middleware/withAuth.js';
import type { InProcessUser } from './inProcess.js';

/**
 * The MCP door: OAuth 2.1 with WorkOS AuthKit as the authorization server (Standalone
 * Connect, so users sign in with their existing Firebase account on the web app's /connect
 * page; see ./workosConnect.ts). Ported from Tools2Win Data Studio
 * (expert-spork/apps/ai-api/lib/mcp/oauth.ts). Plan: docs/plans/mcp-server.md.
 *
 * The API is only the resource server. It publishes where to get a token (RFC 9728),
 * checks every request's token locally against AuthKit's keys, and then decides whether
 * the user may act *now*: the token says only which Firebase user it was issued to, while
 * the Firebase record (disabled, email verified) is read on every request.
 * No OAuth vendor re-checks it at refresh time, so a disabled account loses access on its
 * next call, not its next sign-in.
 */
export type McpOAuthConfig = {
  /** The connector URL users paste into their AI app; tokens must carry it as `aud`. */
  resourceUrl: URL;
  /** The AuthKit domain, e.g. https://example.authkit.app. */
  issuer: string;
  /** Access-token claim carrying the Firebase uid (a WorkOS JWT template sets it from the user's external id). */
  uidClaim: string;
};

/** The door exists only when it is configured. */
export function mcpOAuthConfigFromEnv(env: NodeJS.ProcessEnv = process.env): McpOAuthConfig | null {
  const resource = env.MCP_RESOURCE_URL?.trim();
  const issuer = env.MCP_AUTH_ISSUER?.trim();
  if (!resource || !issuer) return null;
  return {
    resourceUrl: new URL(resource),
    issuer: issuer.replace(/\/+$/, ''),
    uidClaim: env.MCP_UID_CLAIM?.trim() || 'firebase_uid',
  };
}

function invalidToken(message: string): OAuthError {
  return new OAuthError(OAuthErrorCode.InvalidToken, message);
}

/** Same comparison the SDK makes for `expectedResource`: ignore a fragment and one trailing slash. */
function sameResource(a: string, b: URL): boolean {
  const norm = (value: string) => value.replace(/#.*$/, '').replace(/\/$/, '');
  return norm(a) === norm(b.href);
}

/**
 * Verifies AuthKit access tokens locally against the AuthKit JWKS: signature, issuer and
 * expiry here, audience in `verifyBearerToken` (which compares `AuthInfo.resource` with
 * the connector URL). `keys` is injectable for tests.
 */
export function makeTokenVerifier(
  config: McpOAuthConfig,
  keys: JWTVerifyGetKey = createRemoteJWKSet(new URL(`${config.issuer}/oauth2/jwks`))
): OAuthTokenVerifier {
  return {
    async verifyAccessToken(token) {
      let payload: JWTPayload;
      try {
        ({ payload } = await jwtVerify(token, keys, { issuer: config.issuer, requiredClaims: ['exp', 'iat', 'sid'] }));
      } catch {
        throw invalidToken('The access token is invalid or has expired.');
      }
      if (typeof payload.sid !== 'string' || !payload.sid.trim() ||
          typeof payload.iat !== 'number' || payload.iat > Date.now() / 1000 + 30) {
        throw invalidToken('Invalid consent or issue time.');
      }
      const firebaseUid = payload[config.uidClaim];
      if (typeof firebaseUid !== 'string' || !firebaseUid) {
        throw invalidToken(`The access token carries no ${config.uidClaim} claim.`);
      }
      const audiences = Array.isArray(payload.aud) ? payload.aud : payload.aud ? [payload.aud] : [];
      // Only a token minted for this connector: any other audience, URL or not, is refused here
      // as invalid_token so the client knows to get a new one.
      const resource = audiences.find(aud => sameResource(aud, config.resourceUrl));
      if (!resource) throw invalidToken('The access token is not for this connector.');
      const oauthClient = payload.client_id ?? payload.azp;
      return {
        token,
        clientId: typeof oauthClient === 'string' ? oauthClient : 'unknown',
        scopes: typeof payload.scope === 'string' ? payload.scope.split(' ').filter(Boolean) : [],
        expiresAt: payload.exp,
        resource: new URL(resource),
        extra: { firebaseUid, sid: payload.sid, issuedAt: payload.iat },
      };
    },
  };
}

/** Why a verified token's user may not use the connector right now. */
export class McpAccessDenied extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'McpAccessDenied';
  }
}

type Consent = { sid: string; issuedAt: number };

async function currentFirebaseUser(uid: string) {
  let record;
  try {
    record = await admin.auth().getUser(uid);
  } catch (error) {
    if ((error as { code?: unknown })?.code === 'auth/user-not-found') {
      throw new McpAccessDenied('This Batch Journal account no longer exists.');
    }
    throw error;
  }
  return record;
}

// The WorkOS sid is the consent id, stable across refreshes. Never advance
// its first issue time. A refreshed token from an older grant must stay denied.
// For grants unseen before rollout we only know the first token presented.
async function checkConsent(uid: string, consent: Consent, cutoff: number) {
  const consentHash = createHash('sha256').update(consent.sid).digest('hex');
  const where = and(eq(mcpConsents.userId, uid), eq(mcpConsents.consentHash, consentHash));
  let grant = await db.query.mcpConsents.findFirst({ where });
  if (!grant) {
    const firstIssuedAt = new Date(consent.issuedAt * 1000);
    await db.insert(mcpConsents).values({ userId: uid, consentHash, firstIssuedAt }).onConflictDoNothing();
    grant = await db.query.mcpConsents.findFirst({ where });
  }
  if (!grant || grant.firstIssuedAt.getTime() < cutoff || consent.issuedAt * 1000 < cutoff) {
    throw new McpAccessDenied('This connection has expired. Disconnect and reconnect the AI app.');
  }
}

export async function resolveMcpUser(firebaseUid: string, consent: Consent): Promise<InProcessUser> {
  const user = await currentFirebaseUser(firebaseUid);
  if (user.disabled) throw new McpAccessDenied('This Batch Journal account is disabled.');
  if (!user.emailVerified) {
    throw new McpAccessDenied('Verify your email address in the Batch Journal app, then connect again.');
  }
  const cutoff = user.tokensValidAfterTime ? Date.parse(user.tokensValidAfterTime) : 0;
  if (!Number.isFinite(cutoff)) throw new McpAccessDenied('Could not verify this connection.');
  const account = await findOrCreateUser(firebaseUid, user.email);
  await checkConsent(firebaseUid, consent, cutoff);
  return account;
}

async function loadAuthServerMetadata(issuer: string): Promise<OAuthMetadata> {
  const res = await fetch(`${issuer}/.well-known/oauth-authorization-server`, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    await res.body?.cancel().catch(() => {});
    throw new Error(`AuthKit metadata returned ${res.status}`);
  }
  return (await res.json()) as OAuthMetadata;
}

/**
 * Requests one user may make to /mcp per window. Each tool call is one request; a host
 * also lists tools now and then. Generous: it exists to stop a model stuck in a loop,
 * not normal use. Revisit from mcp_tool_calls.
 */
export const MCP_USER_LIMIT = 300;
export const MCP_USER_WINDOW_MS = 15 * 60_000;

/** A fixed-window counter per user. In-memory, like the API's IP limiter. */
export function makeUserLimiter(limit = MCP_USER_LIMIT, windowMs = MCP_USER_WINDOW_MS) {
  const windows = new Map<string, { start: number; count: number }>();
  return (userId: string, now = Date.now(), cost = 1): boolean => {
    let window = windows.get(userId);
    if (!window || now - window.start >= windowMs) {
      window = { start: now, count: 0 };
      windows.set(userId, window);
      if (windows.size > 10_000) {
        for (const [key, value] of windows) if (now - value.start >= windowMs) windows.delete(key);
      }
    }
    window.count += cost;
    return window.count <= limit;
  };
}

/** What the door hands the MCP server for one request: who, and through which AI app. */
export type McpCaller = { user: InProcessUser; oauthClientId: string };

export type McpRequestHandler = (request: Request, caller: McpCaller, parsedBody?: unknown) => Promise<Response>;

type Deps = {
  verifier?: OAuthTokenVerifier;
  resolveUser?: (firebaseUid: string, consent: Consent) => Promise<InProcessUser>;
  authServerMetadata?: (issuer: string) => Promise<OAuthMetadata>;
  /** Charges `cost` messages to the user's window; false once it is over the limit. */
  allow?: (userId: string, now?: number, cost?: number) => boolean;
};

/**
 * Registers the OAuth-protected MCP route and its discovery documents. `handle` serves an
 * authenticated request; `deps` swaps the network-bound pieces (JWKS, user lookup, AuthKit
 * metadata) for tests.
 */
export function registerMcpOAuthRoute(
  app: Hono<any>,
  config: McpOAuthConfig,
  handle: McpRequestHandler,
  deps: Deps = {}
): void {
  const verifier = deps.verifier ?? makeTokenVerifier(config);
  const resolveUser = deps.resolveUser ?? resolveMcpUser;
  const loadMetadata = deps.authServerMetadata ?? loadAuthServerMetadata;
  // Share concurrent requests within one configured connector only.
  let metadata: Promise<OAuthMetadata> | undefined;
  const allow = deps.allow ?? makeUserLimiter();
  const resourceMetadataUrl = getOAuthProtectedResourceMetadataUrl(config.resourceUrl);
  const bearerOptions = { verifier, expectedResource: config.resourceUrl, resourceMetadataUrl };

  const metadataOptions = async (): Promise<AuthMetadataOptions> => ({
    oauthMetadata: await (metadata ??= loadMetadata(config.issuer).catch(error => {
      metadata = undefined;
      throw error;
    })),
    resourceServerUrl: config.resourceUrl,
    resourceName: 'Batch Journal',
  });

  // RFC 9728 puts the document at /.well-known/oauth-protected-resource/<path of the
  // resource>; the 401 challenge points there. Some clients probe the bare well-known path
  // first, so that answers with the same document.
  const discovery = async (c: Context) => {
    let options: AuthMetadataOptions;
    try {
      options = await metadataOptions();
    } catch {
      console.error('[MCP] AuthKit metadata unavailable');
      return c.json({ error: 'The sign-in service is unreachable right now.' }, 503);
    }
    const served = oauthMetadataResponse(c.req.raw, options);
    if (served) return served;
    return c.json(buildOAuthProtectedResourceMetadata(options));
  };
  app.get('/.well-known/oauth-protected-resource', discovery);
  app.get('/.well-known/oauth-protected-resource/*', discovery);
  app.get('/.well-known/oauth-authorization-server', discovery);

  app.all(config.resourceUrl.pathname, async c => {
    // verifyBearerToken + bearerAuthChallengeResponse rather than the SDK's requireBearerAuth
    // gate, whose AuthInfo-or-Response result has to be told apart with instanceof: under
    // @hono/node-server the global Response is swapped for its own class, the SDK's challenge
    // is a native Response, and the check fell through to a bare 401 with no
    // WWW-Authenticate, so clients never found the sign-in (Data Studio, commit e50dada7).
    let auth: AuthInfo;
    try {
      auth = await verifyBearerToken(c.req.header('authorization')?.split(',')[0], bearerOptions);
    } catch (error) {
      return bearerAuthChallengeResponse(error, { resourceMetadataUrl });
    }
    const firebaseUid = auth.extra?.firebaseUid;
    const { sid, issuedAt } = auth.extra ?? {};
    if (typeof sid !== 'string' || typeof issuedAt !== 'number' || typeof firebaseUid !== 'string') return c.json({ error: 'Invalid token.' }, 401);

    // Charged before the account lookup, so a client retrying past its limit costs no
    // database or Firebase work. (Users are keyed by Firebase UID.)
    const body = await readJsonRpcBody(c.req.raw);
    if (body.kind === 'tooLarge') return c.json({ error: 'Request body too large.' }, 413);
    if (!allow(firebaseUid, Date.now(), body.messages)) {
      return c.json({ error: 'Too many requests from this account. Wait a few minutes and try again.' }, 429);
    }

    let user: InProcessUser;
    try {
      user = await resolveUser(firebaseUid, { sid, issuedAt });
    } catch (error) {
      if (error instanceof McpAccessDenied) {
        console.warn('[MCP] Access denied');
        return c.json({ error: error.message }, 403);
      }
      console.error('[MCP] User lookup failed');
      return c.json({ error: 'Could not check your account right now. Please try again shortly.' }, 503);
    }

    return handle(body.request, { user, oauthClientId: auth.clientId }, body.parsed);
  });
}

/** The SDK's own default bound on a POST body. */
export const MCP_MAX_BODY_BYTES = 4 * 1024 * 1024;

type JsonRpcBody =
  | { kind: 'tooLarge' }
  | { kind: 'ok'; request: Request; messages: number; parsed?: unknown };

/**
 * Reads a POST body once, never past `maxBytes`, and counts its JSON-RPC messages. Older
 * protocol versions let a client batch several calls into one POST, and each runs its own
 * API work, so each counts against the limit. The parsed body goes on to the SDK so it isn't
 * parsed twice. A body that isn't JSON counts as one message and goes on as bytes, for the
 * SDK to answer with a parse error.
 */
export async function readJsonRpcBody(request: Request, maxBytes = MCP_MAX_BODY_BYTES): Promise<JsonRpcBody> {
  if (request.method !== 'POST' || !request.body) return { kind: 'ok', request, messages: 1 };
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) return { kind: 'tooLarge' };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return { kind: 'tooLarge' };
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const rebuilt = new Request(request, { body: bytes });
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return { kind: 'ok', request: rebuilt, messages: Array.isArray(parsed) ? Math.max(1, parsed.length) : 1, parsed };
  } catch {
    return { kind: 'ok', request: rebuilt, messages: 1 };
  }
}
