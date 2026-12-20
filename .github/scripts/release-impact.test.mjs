import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { apiInputs, impact, summary } from './release-impact.mjs';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('Firebase uses the same reviewed rules locally and has no tracked project selection', () => {
  const tracked = execFileSync('git', ['ls-files', '--', '.firebaserc'], { encoding: 'utf8' });
  assert.equal(tracked, '');
  for (const file of ['firebase.json', 'sandbox/firebase.json']) {
    assert.equal(JSON.parse(read(file)).storage.rules, 'storage.rules');
  }
  assert.match(read('sandbox/Firebase.Dockerfile'), /"--project","demo-meadcorner"/);
});

test('API checks match the watched paths in the Railway service definition', () => {
  const partial = read('.railway/railway.ts');
  const patterns = partial.match(/watchPatterns:\s*\[([^\]]+)\]/)[1];
  const watched = [...patterns.matchAll(/"([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(watched, apiInputs.map(p => '/' + p + (p.endsWith('/') ? '**' : '')));
  assert.match(partial, /variables:\s*\{ managed: false \}/);
  assert.match(partial, /preDeploy: "pnpm --filter @meadcorner\/api migrate"/);
});

test('official repository identity is consistent across deployment checks', () => {
  const { repository } = JSON.parse(read('infra/official.json'));
  assert.ok(read('.railway/railway.ts').includes('github("' + repository + '"'));
  assert.ok(read('.github/workflows/verify-main.yml').includes("github.repository == '" + repository + "'"));
});

test('distinguish provider settings, shared dependencies and native submission triggers', () => {
  for (const p of ['apps/api/src/index.ts', 'packages/brewing/measurements.ts',
    'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'patches/dep.patch']) {
    assert.equal(impact([p]).api, true, p);
  }
  assert.equal(impact(['apps/api/drizzle/0009.sql']).migrations, true);
  assert.equal(impact(['apps/api-other/config']).api, false);
  const shared = impact(['packages/brewing/recipe.ts']);
  assert.ok(shared.web && !shared.api && shared.native);
  assert.match(summary(shared), /submit both store builds/);
  assert.match(summary(impact(['apps/native/app.json'])), /submit both store builds/);
  assert.match(summary(impact(['storage.rules'])), /explicit Firebase project/);
  assert.match(summary(impact(['.railway/railway.ts'])), /does not apply/);
  assert.doesNotMatch(summary(impact(['apps/native/untrusted\n## title'])), /untrusted/);
});
