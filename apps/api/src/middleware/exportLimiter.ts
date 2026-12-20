import { rateLimiter } from 'hono-rate-limiter';
import type { MiddlewareHandler } from 'hono';
import type { Variables } from '../types.js';

// Per-user limit for data exports, on top of the global limiter. An export
// reads every row a user owns, so it costs far more than an ordinary request.
// Only for routes behind withAuth: the key is the signed-in user. In memory,
// so each API instance keeps its own count.
export function exportLimiter(limit: number, windowMs: number): MiddlewareHandler<{ Variables: Variables }> {
  return rateLimiter<{ Variables: Variables }>({
    windowMs,
    limit,
    standardHeaders: true,
    keyGenerator: (c) => c.get('user').id,
    message: { error: 'Too many exports. Please try again later.' },
    // A 503 means every export slot was busy and nothing ran (see
    // MAX_ACTIVE_EXPORTS), so it gives the attempt back. Every other
    // response counts.
    skipFailedRequests: true,
    requestWasSuccessful: (c) => c.res.status !== 503,
  });
}
