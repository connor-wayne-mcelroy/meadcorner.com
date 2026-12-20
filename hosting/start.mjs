// Independent web + API entry point. Runs inside the hosting image only.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';

const env = process.env;
const site = new URL(env.FRONTEND_URL);
assert.ok(site.protocol === 'https:' && site.origin === env.FRONTEND_URL,
  'SITE_ORIGIN must be an HTTPS origin without a path or trailing slash');
assert.ok(/^[a-f0-9]{64}$/i.test(env.HYDROMETER_TOKEN_KEY), 'Expected a 32-byte hex hydrometer key');
const account = JSON.parse(readFileSync('/run/secrets/firebase_admin', 'utf8'));
assert.ok(account.project_id === env.FIREBASE_PROJECT_ID && account.client_email && account.private_key,
  'Check the Firebase project and service account');
env.FIREBASE_CLIENT_EMAIL = account.client_email;
env.FIREBASE_PRIVATE_KEY = account.private_key;
env.DATABASE_URL = 'postgresql://journal:' + encodeURIComponent(env.JOURNAL_PASSWORD) + '@db:5432/journal';
execFileSync('node_modules/.bin/drizzle-kit', ['migrate'], { stdio: 'inherit' });
const { pool } = await import('./dist/src/drizzleClient.js');
// Reference rows only. No demo users or example batches.
await pool.query(readFileSync('seed.sql', 'utf8'));
const { app } = await import('./dist/src/app.js');

const server = new Hono();
server.use('*', secureHeaders({
  referrerPolicy: 'no-referrer',
  contentSecurityPolicy: {
    defaultSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", 'blob:', 'data:', 'https://firebasestorage.googleapis.com'],
    connectSrc: ["'self'", 'https://*.googleapis.com'],
    frameSrc: ['https://*.firebaseapp.com', 'https://www.youtube-nocookie.com'],
    frameAncestors: ["'none'"], formAction: ["'self'"], baseUri: ["'none'"], objectSrc: ["'none'"],
  },
}));
server.use('*', (c, next) => {
  const path = c.req.path;
  if (path.startsWith('/api/') || path.startsWith('/hooks/')) return app.fetch(c.req.raw);
  return next();
});
server.get('/assets/*', serveStatic({ root: '../web/dist' }));
server.get('/assets/*', c => c.notFound());
server.get('/third-party-notices.txt', serveStatic({ path: '../web/dist/third-party-notices.txt' }));
server.get('*', serveStatic({ path: '../web/dist/index.html' }));
serve({ fetch: server.fetch, port: 3000 }, () => console.log('Journal ready'));
