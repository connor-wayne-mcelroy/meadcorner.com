import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { previewEnv, verifyPreview } from './check-native-preview.mjs';

test('snapshot has no Expo publishing target', () => {
  const app = JSON.parse(readFileSync(new URL('../../apps/native/app.json', import.meta.url), 'utf8')).expo;
  assert.deepEqual(app.updates, { enabled: false });
  assert.equal(app.extra.eas, undefined);
  assert.equal(app.android.googleServicesFile, undefined);
  assert.equal(previewEnv().EXPO_PUBLIC_SANDBOX, '1');
});

test('offline exports replace inherited public settings with synthetic values', () => {
  const env = previewEnv({ EXPO_PUBLIC_API_URL: 'hosted', EXPO_PUBLIC_OTHER: 'unrelated' });
  assert.equal(env.EXPO_PUBLIC_SANDBOX, '1');
  assert.equal(env.EXPO_NO_DOTENV, '1');
  assert.equal(env.EXPO_OFFLINE, '1');
  assert.equal(env.EXPO_PUBLIC_OTHER, undefined);
  for (const key of ['API_URL', 'FIREBASE_PROJECT_ID', 'FIREBASE_STORAGE_BUCKET', 'SHARE_BASE_URL']) {
    assert.match(env['EXPO_PUBLIC_' + key], /^https:\/\/isolation-probe\.invalid\//);
  }
});

test('check all JS chunks and reject empty, incomplete and mixed exports', t => {
  const directory = mkdtempSync(join(tmpdir(), 'preview-fixture-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  assert.throws(() => verifyPreview(directory), /No JavaScript/);
  const entry = join(directory, 'app.js');
  writeFileSync(entry, 'demo-meadcorner');
  assert.throws(() => verifyPreview(directory), /Missing local/);
  writeFileSync(entry, 'demo-meadcorner 127.0.0.1:5180 127.0.0.1:9099 9199');
  verifyPreview(directory);
  writeFileSync(join(directory, 'chunk.js'), previewEnv().EXPO_PUBLIC_API_URL);
  assert.throws(() => verifyPreview(directory), /Hosted settings/);
});
