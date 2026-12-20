import type { MiddlewareHandler } from 'hono';

// Rejects a JSON array body longer than `max` before zod sees it. Zod 3 still
// validates every element after a failed .max(), so on its own the schema
// can't stop an oversized array from costing memory and CPU
// (GHSA-mrhx-c7xc-m3w5). Hono caches the parsed body, so the validator that
// follows doesn't parse it again. Anything that isn't an over-long array is
// left for the validator to judge.
export function maxArrayLength(max: number): MiddlewareHandler {
  return async (c, next) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return next();
    }
    if (Array.isArray(body) && body.length > max) {
      return c.json({ error: `At most ${max} items per request` }, 400);
    }
    return next();
  };
}
