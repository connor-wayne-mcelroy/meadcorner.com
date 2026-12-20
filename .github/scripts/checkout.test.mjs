import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const dir = new URL('../workflows/', import.meta.url);

test('workflow checkouts use one pinned revision and leave no credentials', () => {
  const revisions = new Set();
  for (const name of readdirSync(dir).filter(file => /\.ya?ml$/.test(file))) {
    const workflow = readFileSync(new URL(name, dir), 'utf8');
    const steps = workflow.split(/^\s*-\s+uses:\s*/m).slice(1);
    for (const step of steps) {
      const match = step.match(/^actions\/checkout@([a-f0-9]{40})(?:\s|$)/);
      if (!match) continue;
      revisions.add(match[1]);
      const settings = step.split(/^\s*-\s/m)[0];
      assert.match(settings, /^\s*persist-credentials:\s*false\s*$/m, name);
    }
    assert.equal(steps.filter(s => /^actions\/checkout@[a-f0-9]{40}(?:\s|$)/.test(s)).length,
      (workflow.match(/uses:\s*actions\/checkout@/g) || []).length, name);
  }
  assert.equal(revisions.size, 1);
});
