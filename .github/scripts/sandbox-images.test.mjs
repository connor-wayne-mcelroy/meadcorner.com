import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('sandbox builds use pinned images and the same Node and PostgreSQL versions', () => {
  const from = path => {
    const stages = new Set();
    const images = [];
    for (const [, image, stage] of read(path).matchAll(/^FROM\s+(\S+)(?: +AS +(\S+))?/gmi)) {
      if (!stages.has(image)) images.push(image);
      if (stage) stages.add(stage);
    }
    return images;
  };
  const app = from('sandbox/App.Dockerfile');
  const emulator = from('sandbox/Firebase.Dockerfile');
  const services = Array.from(read('sandbox/compose.yaml').matchAll(/^\s*image:\s*(\S+)/gm), m => m[1]);
  const node = app.find(image => image.startsWith('node:'));
  const postgres = services.find(image => image.startsWith('postgres:'));
  assert.ok(node && emulator.includes(node));
  assert.deepEqual(from('hosting/Dockerfile'), [node]);
  assert.ok(postgres && read('hosting/compose.yaml').includes(postgres));
  assert.ok(postgres && read('.github/workflows/sandbox.yml').includes(postgres));
  for (const image of [...app, ...emulator, ...services]) {
    assert.match(image, /@sha256:[0-9a-f]{64}$/);
  }
});
