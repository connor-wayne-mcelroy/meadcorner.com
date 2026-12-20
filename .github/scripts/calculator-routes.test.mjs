import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const apps = new URL('../../apps/', import.meta.url);
const read = path => readFileSync(new URL(path, apps), 'utf8');
const native = 'native/app/(app)/tools/';

test('calculator links, sitemap and both app routers agree', () => {
  const paths = file => [...read(file).replace(/^\s*\/\/.*$/gm, '').matchAll(/\/tools\/([a-z0-9-]+-calculator)\b/g)]
    .map(match => match[1]).sort();
  const catalog = paths('web/src/constants/calculators.ts');
  assert.ok(catalog.length > 0);
  assert.equal(new Set(catalog).size, catalog.length);
  for (const file of [
    'web/src/App.tsx', 'web/src/hooks/useGoogleAnalytics.ts', 'web/public/sitemap.xml',
    'web/src/pages/tools/index.tsx', native + 'index.tsx',
  ]) {
    assert.deepEqual(paths(file), catalog, file);
  }
  const screens = readdirSync(new URL(native, apps)).filter(file => file.endsWith('-calculator.tsx'));
  assert.deepEqual(screens.sort(), catalog.map(name => name + '.tsx').sort());
});
