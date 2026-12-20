import type { MiddlewareHandler } from 'hono';
import type { Variables } from '../types.js';
import { exportLimiter } from './exportLimiter.js';

// All PDF routes share the same allowance per account. As for CSV exports,
// a busy response gives the attempt back. Mount only after authentication.
export const pdfRateLimit = exportLimiter(30, 15 * 60 * 1000);

// Rendering buffers images and finished documents in this process. One
// customer cannot occupy every slot. No waiting queue holds request bodies.
const rendering = new Set<string>();
const maxConcurrent = 3;
export const pdfCapacity: MiddlewareHandler<{ Variables: Variables }> = async (c, next) => {
  const uid = c.get('user').id;
  if (rendering.has(uid) || rendering.size >= maxConcurrent) {
    c.header('Retry-After', '5');
    return c.json({ error: 'PDF generation is busy. Try again in a few seconds.' }, 503);
  }
  rendering.add(uid);
  try {
    await next();
  } finally {
    rendering.delete(uid);
  }
};
