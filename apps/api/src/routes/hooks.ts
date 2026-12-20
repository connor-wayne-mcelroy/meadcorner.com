import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { rateLimiter } from 'hono-rate-limiter';
import { getIpFromHeaders } from '../middleware/limiter.js';
import { ingestReading } from '../services/hydrometers/ingest.js';
import { maybeRunRetentionCleanup } from '../services/hydrometers/retention.js';
import { parseRequestBody, resolveBrand, type HookSource } from '../utils/hydrometerPayload.js';
import { isWellFormedIngestToken } from '../utils/hydrometerTokens.js';

// Public ingest for hydrometer readings: POST /hooks/<rapt|tilt|custom>/<token>.
// The path picks the brand (see resolveBrand); /custom takes Brewfather-style
// custom streams and iSpindel's HTTP format from iSpindel, GravityMon,
// Node-RED, Home Assistant and similar senders.
//
// Mounted outside /api/*, so CORS, the global per-IP limiter and Firebase
// auth don't apply: senders are RAPT's cloud and Tilt relays, and every RAPT
// user's stream arrives from RAPT's servers, which would share one bucket in
// the global limiter. The token in the path is the only credential, so this
// router never logs the request path.

const MAX_BODY_BYTES = 8 * 1024;
const RAW_PAYLOAD_MAX_CHARS = 2048;

// Coarse protection before any database work. Generous enough for RAPT's
// shared servers at current scale; in memory, so revisit if the API ever runs
// more than one instance.
const hooksLimiter = rateLimiter({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: true,
  keyGenerator: (c) => getIpFromHeaders(c),
  message: { error: 'Too many requests' },
});

// Per token, after the per-IP guard: the IP limit is shared by every RAPT user, so on
// its own it neither stops one leaked token from filling a batch's chart nor keeps one
// noisy stream from using up everyone's allowance. Real devices report every few
// minutes at most; repeats inside the duplicate window aren't stored anyway.
const tokenLimiter = rateLimiter({
  windowMs: 60 * 1000,
  limit: 12,
  standardHeaders: false,
  keyGenerator: (c) => `token:${c.req.param('token') ?? ''}`,
  message: { error: 'Too many requests' },
});

// Postgres text and jsonb can't hold U+0000, so a NUL would fail the insert with a 500.
function stripNul<T>(value: T): T {
  if (typeof value === 'string') return value.replace(/\u0000/g, '') as T;
  if (Array.isArray(value)) return value.map(stripNul) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [stripNul(k), stripNul(v)])) as T;
  }
  return value;
}

function toRawPayload(body: Record<string, unknown> | null, text: string): unknown {
  if (body) {
    const serialized = JSON.stringify(body);
    if (serialized.length <= RAW_PAYLOAD_MAX_CHARS) return body;
  }
  return { unparsed: text.slice(0, RAW_PAYLOAD_MAX_CHARS) };
}

const hooksRouter = new Hono()
  .use('*', hooksLimiter)
  .post(
    '/:source{rapt|tilt|custom}/:token',
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c) => c.json({ error: 'Payload too large' }, 413),
    }),
    // Shape first, so random tokens don't each get a limiter entry.
    async (c, next) => (isWellFormedIngestToken(c.req.param('token') ?? '') ? next() : c.json({ error: 'Not found' }, 404)),
    tokenLimiter,
    async (c) => {
      const token = c.req.param('token');
      if (!isWellFormedIngestToken(token)) {
        return c.json({ error: 'Not found' }, 404);
      }
      const source = c.req.param('source') as HookSource;

      const text = (await c.req.text()).replace(/\u0000/g, '');
      const body = stripNul(parseRequestBody(text));
      const brand = resolveBrand(source, body);
      const outcome = await ingestReading({ brand, token, body, rawPayload: toRawPayload(body, text) });

      if (outcome.status !== 'unknown_token') {
        // Runs alongside the response, never inside the ingest transaction.
        void maybeRunRetentionCleanup();
      }

      switch (outcome.status) {
        case 'unknown_token':
          return c.json({ error: 'Not found' }, 404);
        case 'rejected':
          return c.json({ error: outcome.reason }, 422);
        case 'ignored':
        case 'discarded':
          // Acknowledged but not stored. 200 on purpose: RAPT counts non-2xx
          // deliveries as stream errors and TiltBridge as failures. The reason
          // is also recorded on the hydrometer for the app to show.
          return c.json({ ok: true, stored: false, note: outcome.reason }, 200);
        case 'archived':
          return c.json({ ok: true, stored: false, note: 'Archived hydrometer; readings are not stored' }, 200);
        default:
          return c.json({ ok: true, stored: outcome.status === 'stored' }, 200);
      }
    },
  );

export default hooksRouter;
