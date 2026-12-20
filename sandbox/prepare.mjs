// Sandbox images only. Keep bucket, owner and object checks intact. Fail on upstream drift.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const dev = process.argv[2] === '--dev';
assert.equal(process.cwd(), dev ? '/workspace/apps/api' : '/workspace');
assert.ok(dev || process.argv[2] === '--sandbox-image');

function replace(file, production, local) {
  const path = '/workspace/' + file;
  const source = readFileSync(path, 'utf8');
  if (dev && !source.includes(production) && source.split(local).length === 2) return;
  assert.equal(source.split(production).length, 2, 'Review sandbox URL adaptation for ' + file);
  writeFileSync(path, source.replace(production, local));
}

replace('apps/api/src/utils/storageUrls.ts',
  "parsed.protocol !== 'https:' || parsed.host !== FIREBASE_STORAGE_HOST",
  "parsed.origin !== 'http://127.0.0.1:9199'");
replace('apps/api/src/schemas/profile.ts',
  'https://firebasestorage.googleapis.com/', 'http://127.0.0.1:9199/');
