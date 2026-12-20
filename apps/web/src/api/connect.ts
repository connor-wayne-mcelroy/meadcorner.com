import { ensureOk, mcpAuthClient } from './honoClient';

export class ConnectError extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message);
    this.name = 'ConnectError';
  }
}

/**
 * Finish connecting an AI app (Claude, ChatGPT, ...) to the Batch Journal MCP connector.
 *
 * AuthKit sent the user to /connect with an `external_auth_id`; the API tells AuthKit who
 * the signed-in user is and returns the AuthKit URL to continue at (its consent screen).
 * See apps/api/src/mcp/workosConnect.ts and docs/plans/mcp-server.md.
 */
export async function completeAiAppConnection(externalAuthId: string): Promise<string> {
  let res;
  try {
    res = await mcpAuthClient.complete.$post({ json: { externalAuthId } });
  } catch {
    // Never reached the API (offline, network error): the id is still unspent.
    throw new ConnectError("Couldn't reach Batch Journal. Check your connection and try again.", true);
  }
  if (!res.ok) {
    try {
      await ensureOk(res, `Connecting failed (${res.status}).`);
    } catch (error) {
      // 429 (our rate limit) or 5xx (the sign-in service down or busy): the id is still unspent.
      throw new ConnectError(error instanceof Error ? error.message : 'Connecting failed.', res.status === 429 || res.status >= 500);
    }
  }
  const body = await res.json();
  if (!('redirectUri' in body) || typeof body.redirectUri !== 'string') {
    throw new Error('The sign-in service sent an unexpected response.');
  }
  return body.redirectUri;
}
