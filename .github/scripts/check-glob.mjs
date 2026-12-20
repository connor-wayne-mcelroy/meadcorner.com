// Inspect the resolved dependency graph. The registry report may show only one path.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const reviewed = new Set([
  '@jest/reporters@29.7.0', '@react-native/codegen@0.83.6', 'jest-config@29.7.0',
  'jest-runtime@29.7.0', 'react-native@0.83.6', 'rimraf@3.0.2', 'test-exclude@6.0.0',
]);

export function checkGlob(projects) {
  assert.ok(Array.isArray(projects), 'Expected a recursive pnpm list');
  const visited = new Set();
  const callers = new Set();
  for (const project of projects) {
    assert.ok(project.name && !visited.has(project.name), 'Invalid workspace name');
    visited.add(project.name);
    function walk(node, parent) {
      for (const group of ['dependencies', 'devDependencies', 'optionalDependencies']) {
        for (const [alias, child] of Object.entries(node[group] ?? {})) {
          const name = child.name ?? alias;
          if (name === 'glob' || alias === 'glob') {
            assert.equal(typeof child.version, 'string');
            if (/^7\./.test(child.version)) {
              assert.equal(child.version, '7.2.3');
              assert.equal(project.name, '@meadcorner/native', 'Legacy glob outside native');
              assert.ok(reviewed.has(parent), 'Unreviewed legacy glob caller');
              callers.add(parent);
            }
          }
          walk(child, name + '@' + child.version);
        }
      }
    }
    walk(project, project.name);
  }
  for (const name of ['mead-corner', '@meadcorner/native', '@meadcorner/web', '@meadcorner/api', '@meadcorner/brewing']) {
    assert.ok(visited.has(name), 'Incomplete workspace inventory');
  }
  return callers.size;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const count = checkGlob(JSON.parse(readFileSync(0, 'utf8').replace(/^\uFEFF/, '')));
  console.log('Reviewed native legacy glob callers:', count);
}
