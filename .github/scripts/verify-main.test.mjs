import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { checkHeaders, deployed, hasMerge } from './verify-main.mjs';

test('requires a merged PR for the exact tip on this repository', () => {
  const base = { ref: 'main', repo: { full_name: 'connor-wayne-mcelroy/meadcorner.com' } };
  const pr = { merged_at: 'today', merge_commit_sha: 'abc', base };
  assert.ok(hasMerge([pr], 'abc'));
  assert.ok(!hasMerge([], 'abc'));
  assert.ok(!hasMerge([pr], 'def'));
  assert.ok(!hasMerge([{ ...pr, merged_at: null }], 'abc'));
  assert.ok(!hasMerge([{ ...pr, base: { ...base, ref: 'dev' } }], 'abc'));
  assert.ok(!hasMerge([{ ...pr, base: { ...base, repo: { full_name: 'fork' } } }], 'abc'));
});

const { railway } = JSON.parse(readFileSync(new URL('../../infra/official.json', import.meta.url)));
const web = { context: 'Vercel', state: 'success', creator: { login: 'vercel[bot]' } };
const api = {
  context: railway.context, state: 'success', creator: { login: 'railway-app[bot]' },
  target_url: railway.serviceUrl + '?id=fixture&environmentId=' + railway.productionEnvironment,
};

test('requires the latest production statuses even if staging succeeds first', () => {
  const staging = { ...api, target_url: railway.serviceUrl + '?environmentId=staging' };
  assert.ok(deployed([web, api]));
  assert.ok(deployed([web, staging, api]));
  assert.ok(!deployed([web, staging]));
  assert.ok(!deployed([web, { ...api, state: 'pending' }, api]));
  assert.throws(() => deployed([web, staging, { ...api, state: 'failure' }, api]));
  assert.throws(() => deployed([{ ...web, state: 'error' }, api]));
  assert.ok(!deployed([web, { ...api, creator: { login: 'someone' } }]));
  assert.ok(!deployed([{ ...web, creator: null }, api]));
  assert.ok(!deployed([web, { ...api, target_url: api.target_url.replace('railway.com', 'example.test') }]));
});

test('accepts an explicit Railway skip only when API inputs did not change', () => {
  const skip = { ...api, target_url: railway.serviceUrl, description: 'No deployment needed - watched paths not modified' };
  assert.ok(deployed([web, skip], false));
  assert.ok(!deployed([web, skip], true));
  assert.ok(!deployed([web], false));
  assert.ok(!deployed([web, { ...skip, description: 'Success' }], false));
});

test('detects missing or weakened headers', () => {
  const headers = new Headers({
    'content-security-policy': "frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
    'referrer-policy': 'strict-origin',
    'x-frame-options': 'DENY',
    'x-content-type-options': 'nosniff',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    'strict-transport-security': 'max-age=63072000',
    'content-security-policy-report-only': 'report-uri https://mead-corner-api-production.up.railway.example.test/csp-report',
  });
  checkHeaders(headers);
  for (const key of headers.keys()) {
    const missing = new Headers(headers);
    missing.delete(key);
    assert.throws(() => checkHeaders(missing), key);
  }
  assert.throws(() => checkHeaders(headers, '/connect'));
  const connect = new Headers(headers);
  connect.set('referrer-policy', 'no-referrer');
  checkHeaders(connect, '/connect');
  for (const [name, value] of [
    ['strict-transport-security', 'max-age=0'],
    ['permissions-policy', 'camera=*, microphone=(), geolocation=()'],
    ['content-security-policy-report-only', 'report-uri https://staging.example.test/csp-report'],
  ]) {
    const weaker = new Headers(headers);
    weaker.set(name, value);
    assert.throws(() => checkHeaders(weaker));
  }
  headers.set('content-security-policy', "frame-ancestors *; object-src 'none'; base-uri 'none'");
  assert.throws(() => checkHeaders(headers));
});
