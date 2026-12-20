import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { decodeArtwork, officialText } from '../../infra/prepare.mjs';

test('official builds retain the journal action and replace example endpoints', () => {
  const result = officialText('Batch Journal · Add to Batch Journal · https://www.journal.example.test');
  assert.equal(result, 'Mead Corner · Add to Batch Journal · https://www.meadcorner.com');
  assert.equal(officialText(result), result);
});

test('release assets must match the reviewed digest before parsing', () => {
  const data = Buffer.from('{}');
  const hash = createHash('sha256').update(data).digest('hex');
  assert.deepEqual(decodeArtwork(data, hash), {});
  assert.throws(() => decodeArtwork(Buffer.from('invalid'), hash), /digest/);
});
