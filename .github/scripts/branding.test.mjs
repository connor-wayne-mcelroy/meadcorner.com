import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');

test('fork builds use independent branding and omit official artwork', () => {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0');
  const official = /^(apps\/native\/assets\/images\/(adaptive-icon|favicon|icon|splash-icon|transparent-logo)\.png|apps\/web\/(src\/assets\/logo\/.*|public\/(favicon\.ico|og-image\.png))|docs\/screenshots\/(journal|fermentation)\.png)$/;
  assert.deepEqual(tracked.filter(path => official.test(path)), []);
  assert.equal(JSON.parse(read('apps/native/app.json')).expo.name, 'Batch Journal');
  for (const path of ['apps/native/app.config.js', 'apps/api/src/services/email.ts']) {
    assert.doesNotMatch(read(path), /mead corner/i);
  }
  for (const path of ['apps/web/index.html', 'hosting/index.html', 'sandbox/index.html']) {
    assert.match(read(path), /<title>Batch Journal/);
    assert.doesNotMatch(read(path), /apple-itunes-app|og-image\.png/);
  }
});
