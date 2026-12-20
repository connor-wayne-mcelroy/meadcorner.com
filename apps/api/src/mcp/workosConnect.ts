import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { admin } from '../firebaseAdmin.js';
import type { Variables } from '../types.js';

const WORKOS_COMPLETE_URL = 'https://api.workos.com/authkit/oauth2/complete';

const completeSchema = z.object({ externalAuthId: z.string().trim().min(1).max(500) });

/**
 * The hand-off from our sign-in to AuthKit (WorkOS Standalone Connect).
 *
 * When an AI app starts connecting, AuthKit sends the user to the web app's /connect page
 * with an `external_auth_id`. The page signs them in with Firebase as usual and posts that
 * id here. This route sits behind withAuth, so the caller already has a verified email.
 * We tell AuthKit who they are and hand back the URL AuthKit wants them sent to next: its
 * consent screen, after which it issues the AI app its tokens.
 *
 * The Firebase uid goes to AuthKit as the user's id, which AuthKit keeps as their external
 * id; a JWT template copies it into every access token as `firebase_uid`, and that claim is
 * how /mcp knows whose batches a token may reach (./oauth.ts).
 *
 * Ported from Tools2Win Data Studio (expert-spork/apps/ai-api/lib/mcp/workosConnect.ts).
 */
export function mcpAuthRouter(fetchImpl: typeof fetch = fetch) {
  return new Hono<{ Variables: Variables }>().post('/complete', zValidator('json', completeSchema), async c => {
    const apiKey = process.env.WORKOS_API_KEY?.trim();
    const issuer = process.env.MCP_AUTH_ISSUER?.trim();
    if (!apiKey || !issuer) {
      return c.json({ error: 'Connecting AI apps is not set up on this server yet.' }, 503);
    }

    const { externalAuthId } = c.req.valid('json');
    const user = c.get('user');
    const firebaseUser = await admin.auth().getUser(user.id);
    // The ID token can be up to an hour old: hold the hand-off to the account as it is now.
    if (firebaseUser.disabled) return c.json({ error: 'This Batch Journal account is disabled.' }, 403);
    if (!firebaseUser.emailVerified) {
      return c.json({ error: 'Verify your email address, then connect again from your AI app.' }, 403);
    }
    const email = firebaseUser.email ?? user.email;
    if (!email) return c.json({ error: 'Your account has no email address, which sign-in requires.' }, 400);
    const [firstName, ...rest] = (firebaseUser.displayName ?? '').trim().split(/\s+/).filter(Boolean);

    let res: Response;
    try {
      res = await fetchImpl(WORKOS_COMPLETE_URL, {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
        redirect: 'error',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          external_auth_id: externalAuthId,
          user: {
            id: user.id,
            email,
            ...(firstName ? { first_name: firstName } : {}),
            ...(rest.length ? { last_name: rest.join(' ') } : {}),
          },
        }),
      });
    } catch {
      console.error('[MCP] WorkOS unreachable');
      return c.json({ error: 'The sign-in service is unreachable right now. Try again shortly.' }, 502);
    }

    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      console.warn('[MCP] WorkOS rejected completion:', res.status);
      // A rate limit or an outage at WorkOS isn't fixed by starting over: say to retry.
      if (res.status === 429 || res.status >= 500) {
        return c.json({ error: 'The sign-in service is busy or unavailable right now. Try again shortly.' }, 503);
      }
      // Otherwise an expired or reused external_auth_id is the common case: the user took
      // too long, or reloaded the page after it already completed.
      return c.json({ error: 'This connection request has expired. Start connecting again from your AI app.' }, 400);
    }

    const { redirect_uri: redirectUri } = (await res.json().catch(() => ({}))) as { redirect_uri?: unknown };
    // Only ever send the browser on to AuthKit itself.
    let sameOrigin = false;
    try {
      sameOrigin = typeof redirectUri === 'string' && new URL(redirectUri).origin === new URL(issuer).origin;
    } catch {
      sameOrigin = false;
    }
    if (!sameOrigin) {
      console.error('[MCP] WorkOS returned an unexpected redirect.');
      return c.json({ error: 'The sign-in service sent an unexpected response.' }, 502);
    }

    console.log('[MCP] Connection completed');
    return c.json({ redirectUri: redirectUri as string });
  });
}

export type McpAuthType = ReturnType<typeof mcpAuthRouter>;
