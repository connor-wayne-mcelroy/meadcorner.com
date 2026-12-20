import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { rateLimiter } from 'hono-rate-limiter';
import { getIpFromHeaders } from '../middleware/limiter.js';

// Receives Content-Security-Policy violation reports from the web app
// (apps/web/vercel.json, report-uri) and logs one compact line per report, so
// the policy can be tuned from real traffic before it is enforced. No auth:
// browsers send these on their own. Mounted outside /api (see app.ts) with its
// own per-IP limit, and nothing is stored.

const MAX_REPORT_BYTES = 16 * 1024;

// Paths include bearer credentials (bottle tags and webhook tokens). Malformed
// URLs, data payloads and relative paths must never fall back to the raw input.
function reportOrigin(value: unknown): string {
  if (typeof value !== 'string') return '?';
  if (['inline', 'eval', 'wasm-eval', 'self'].includes(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin.slice(0, 255);
    if (['data:', 'blob:', 'about:'].includes(url.protocol)) return url.protocol;
  } catch {
    // Unparseable input.
  }
  return '?';
}

type Report = Record<string, unknown>;

// Two formats: the legacy report-uri one ({ "csp-report": {...} }, kebab-case
// keys) and the Reporting API one ([{ type, body: {...} }], camelCase keys).
function reportsFrom(payload: unknown): Report[] {
  if (Array.isArray(payload)) {
    return payload
      .filter((r): r is { type?: unknown; body?: unknown } => typeof r === 'object' && r !== null)
      .filter((r) => r.type === 'csp-violation' && typeof r.body === 'object' && r.body !== null)
      .map((r) => r.body as Report);
  }
  const legacy = (payload as { 'csp-report'?: unknown } | null)?.['csp-report'];
  return typeof legacy === 'object' && legacy !== null ? [legacy as Report] : [];
}

function pick(report: Report, ...keys: string[]): unknown {
  for (const key of keys) if (report[key] !== undefined) return report[key];
  return undefined;
}

const cspReportRouter = new Hono().post(
  '/',
  rateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    keyGenerator: getIpFromHeaders,
    handler: (c) => c.body(null, 429),
  }),
  bodyLimit({ maxSize: MAX_REPORT_BYTES, onError: (c) => c.body(null, 413) }),
  async (c) => {
    let payload: unknown;
    try {
      payload = JSON.parse(await c.req.text());
    } catch {
      return c.body(null, 400);
    }
    for (const report of reportsFrom(payload).slice(0, 10)) {
      const directive = pick(report, 'effective-directive', 'effectiveDirective', 'violated-directive');
      const blocked = pick(report, 'blocked-uri', 'blockedURL');
      const page = pick(report, 'document-uri', 'documentURL');
      const disposition = pick(report, 'disposition') === 'enforce' ? 'enforce' : 'report';
      const name = typeof directive === 'string' && /^[a-z-]{1,40}$/.test(directive) ? directive : '?';
      console.warn(
        `[CSP] ${disposition} ${name} blocked=${reportOrigin(blocked)} page=${reportOrigin(page)}`,
      );
    }
    return c.body(null, 204);
  },
);

export default cspReportRouter;
