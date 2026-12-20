import type { Context } from 'hono';
import type { User } from '../types.js';

/**
 * How the MCP door hands its already-verified user to the REST routes it calls in-process
 * (see ./apiClient.ts). The user rides in `c.env` under this Symbol. A Symbol-keyed value
 * can only be set by code in this process: `app.request(path, init, env)` is the only way
 * to give a request an env, and @hono/node-server's own env carries no Symbols. Nothing on
 * the network can reach this path.
 */
const IN_PROCESS_USER = Symbol('meadcorner.inProcessUser');

export type InProcessUser = User;

export function inProcessEnv(user: InProcessUser): Record<symbol, InProcessUser> {
  return { [IN_PROCESS_USER]: user };
}

/** The user an in-process request runs as, or undefined for every request from the network. */
export function inProcessUser(c: Context): InProcessUser | undefined {
  const env = c.env as Record<symbol, unknown> | undefined;
  const user = env && typeof env === 'object' ? env[IN_PROCESS_USER] : undefined;
  if (user && typeof user === 'object' && typeof (user as InProcessUser).id === 'string') {
    return user as InProcessUser;
  }
  return undefined;
}
