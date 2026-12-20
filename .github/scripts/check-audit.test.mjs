import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const checker = fileURLToPath(new URL('./check-audit.mjs', import.meta.url));
const legacy = {
  github_advisory_id: 'GHSA-c6wh-w8c3-cv3g',
  module_name: 'glob',
  severity: 'moderate',
  findings: [{ version: '7.2.3' }],
};

function check(t, advisories, counts = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'audit-policy-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, 'report.json');
  const vulnerabilities = { moderate: 0, high: 0, critical: 0, ...counts };
  writeFileSync(path, JSON.stringify({ metadata: { totalDependencies: 1, vulnerabilities }, advisories }));
  const result = spawnSync(process.execPath, [checker, path]);
  assert.ifError(result.error);
  return result.status;
}

test('accepts a clean report and the existing exception', t => {
  assert.equal(check(t, {}), 0);
  assert.equal(check(t, { a: legacy }, { moderate: 1 }), 0);
});

test('rejects changes to the exception or unreported findings', t => {
  for (const change of [
    { github_advisory_id: 'different' }, { severity: 'high' },
    { module_name: 'different' }, { findings: [{ version: '7.2.2' }] },
  ]) {
    assert.equal(check(t, { a: { ...legacy, ...change } }, { moderate: 1 }), 1);
  }
  assert.equal(check(t, {}, { moderate: 1 }), 1);
});

test('rejects malformed reports even when totals appear clean', t => {
  assert.equal(check(t, []), 1);
  assert.equal(check(t, {}, { high: -1, critical: 1 }), 1);
  assert.equal(check(t, {}, { high: null }), 1);
});
