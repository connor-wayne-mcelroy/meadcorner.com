// Keep the full report visible. Only the existing legacy glob finding is
// tolerated while its callers require the old callable CommonJS interface.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const report = JSON.parse(readFileSync(process.argv[2], 'utf8'));
assert.ok(report.metadata?.totalDependencies > 0 && report.advisories && !report.error, 'Incomplete audit');
const counts = report.metadata.vulnerabilities;
for (const level of ['moderate', 'high', 'critical']) {
  assert.ok(Number.isSafeInteger(counts[level]) && counts[level] >= 0, 'Invalid audit count');
}
assert.ok(typeof report.advisories === 'object' && !Array.isArray(report.advisories), 'Invalid advisory map');
const advisories = Object.values(report.advisories);
let known = 0;
for (const item of advisories) {
  const versions = item.findings.map(f => f.version);
  console.log(item.severity, item.module_name, versions.join(', '), item.github_advisory_id);
  if (item.github_advisory_id === 'GHSA-c6wh-w8c3-cv3g' &&
      item.module_name === 'glob' && item.severity === 'moderate' &&
      versions.length && versions.every(v => v === '7.2.3')) {
    known += versions.length;
    continue;
  }
  assert.ok(['info', 'low'].includes(item.severity), 'Review the dependency alert above');
}
assert.equal(counts.high + counts.critical, 0);
assert.equal(counts.moderate, known);
if (!known) console.log('No moderate alerts. Remove the legacy glob exception if no longer needed.');
