import { HTTPException } from 'hono/http-exception';
import type { ErrorHandler } from 'hono';

// Never log the request URL (it can contain a device token), error message,
// stack, SQL parameters or upstream response. Keep only known operational codes.
const safeCodes = new Set([
  'ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET', 'ENOTFOUND',
  '23503', '23505', '40001', '40P01', '53300', '57014',
]);

export function errorCategory(error: unknown): string {
  for (let depth = 0; depth < 3 && error instanceof Error; depth++) {
    if ('code' in error && typeof error.code === 'string' && safeCodes.has(error.code)) return error.code;
    error = 'cause' in error ? error.cause : undefined;
  }
  return 'unexpected';
}

export const errorHandler: ErrorHandler = (err, c) => {
  // Preserve Hono's explicit client responses, including malformed input and body limits.
  if (err instanceof HTTPException && err.status < 500) return err.getResponse();
  if (err.message === 'Unauthorized: Admin access required') {
    return c.json({ error: 'Unauthorized: Admin access required' }, 403);
  }
  console.error('[API] Unhandled error', errorCategory(err));
  return c.json({ error: 'Internal Server Error' }, 500);
};
