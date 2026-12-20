// This entry point exists only inside the sandbox image. Never use hosted credentials.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { serve } from '@hono/node-server';
import { getMimeType } from 'hono/utils/mime';
import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';

const dev = process.argv[2] === '--dev';
if (dev) await import('../../sandbox/prepare.mjs');
const origin = 'http://127.0.0.1:5180';
const projectId = 'demo-meadcorner';
const storageBucket = projectId + '.firebasestorage.app';
const local = {
  DATABASE_URL: 'postgresql://sandbox:sandbox@db:5432/sandbox',
  FIREBASE_PROJECT_ID: projectId,
  FIREBASE_STORAGE_BUCKET: storageBucket,
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  FIREBASE_STORAGE_EMULATOR_HOST: '127.0.0.1:9199',
  REVENUECAT_API_KEY: 'sandbox-only',
  HYDROMETER_TOKEN_KEY: dev ? process.env.SANDBOX_SESSION_KEY : randomBytes(32).toString('hex'),
  FRONTEND_URL: origin,
  TAGS_FRONTEND_URL: origin,
  WEB_BASE_URL: origin,
  PUBLIC_API_ORIGIN: origin,
};
if (Object.keys(process.env).some(k => k in local || /^(RAILWAY_|GOOGLE_|FIREBASE_|AWS_|STRIPE_|RESEND_|REVENUECAT_|WORKOS_|MCP_|ADMIN_UID)/.test(k))) {
  throw Error('Refusing inherited service configuration');
}
Object.assign(process.env, local);

const { default: admin } = await import('firebase-admin');
admin.initializeApp({ projectId, storageBucket });
// A hot restart must not recreate deleted accounts, batches or tags.
const seeded = '/tmp/sandbox-seeded-' + process.env.SANDBOX_RUN;
if (!dev || !existsSync(seeded)) {
  execFileSync('node_modules/.bin/drizzle-kit', ['migrate'], { stdio: 'inherit' });
  const { pool } = dev ? await import('./src/drizzleClient.ts') : await import('./dist/src/drizzleClient.js');
  await pool.query(readFileSync('seed.sql', 'utf8'));
  for (const uid of ['alex', 'sam']) {
    const email = uid + '@example.test';
    try {
      await admin.auth().createUser({ uid, email, password: 'local-only', emailVerified: true });
    } catch (err) {
      if (err.code !== 'auth/uid-already-exists') throw err;
    }
    await pool.query(`INSERT INTO users (id, email, preferred_volume_unit_id)
      SELECT $1, $2, id FROM units WHERE key='gallons' ON CONFLICT DO NOTHING`, [uid, email]);
    await pool.query(`INSERT INTO mead_batches (user_id, name, gallons, start_date)
      SELECT $1, 'Orchard Blossom', 1, now() - interval '14 days'
      WHERE NOT EXISTS (SELECT 1 FROM mead_batches WHERE user_id=$1)`, [uid]);
  }

  await pool.query("INSERT INTO tags (user_id, token) SELECT 'sam', $1 WHERE NOT EXISTS (SELECT 1 FROM tags WHERE user_id='sam')", [randomBytes(16).toString('hex')]);
  if (dev) writeFileSync(seeded, 'ready');
}

// Simulate legacy account cleanup only. Feature access must work without billing.
const request = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (init?.method === 'DELETE' && url.origin === 'https://api.revenuecat.com' && /^\/v1\/subscribers\/[^/]+$/.test(url.pathname)) {
    return Response.json({});
  }
  if (!['http://127.0.0.1:9099','http://127.0.0.1:9199'].includes(url.origin)) {
    throw Error('External fetch blocked in sandbox');
  }
  return request(input, init);
};

const { app } = dev ? await import('./src/app.ts') : await import('./dist/src/app.js');
const server = new Hono();
server.use('*', secureHeaders({
  contentSecurityPolicy: {
    defaultSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", 'data:', 'blob:', 'http://127.0.0.1:9199'],
    connectSrc: ["'self'", 'http://127.0.0.1:9099', 'http://127.0.0.1:9199'],
    frameAncestors: ["'none'"], formAction: ["'self'"], baseUri: ["'none'"],
  },
}));
server.use('*', async (c, next) => {
  if (c.req.header('host') !== '127.0.0.1:5180') return c.text('Use ' + origin, 403);
  if (c.req.path.startsWith('/api/')) return app.fetch(c.req.raw);
  await next();
});
if (dev) {
  serve({ fetch: server.fetch, hostname: '127.0.0.1', port: 5181 }, () => console.log('Development sandbox ready at ' + origin));
} else {
  // Serve only build outputs. Never decode a request path into a filesystem path.
  const root = '../web/dist';
  const files = new Map();
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = entry.parentPath + '/' + entry.name;
    files.set(path.slice(root.length), path);
  }
  server.get('*', c => {
    const path = files.get(c.req.path) ?? files.get('/index.html');
    return c.body(readFileSync(path), 200, { 'Content-Type': getMimeType(path) ?? 'application/octet-stream' });
  });
  serve({ fetch: server.fetch, port: 5180 }, () => console.log('Local sandbox ready at ' + origin));
}
