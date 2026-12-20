import assert from 'node:assert/strict';
import test from 'node:test';
import { checkGlob } from './check-glob.mjs';

function inventory(workspace = 'native', parent = 'rimraf', version = '3.0.2') {
  const projects = ['native', 'web', 'api', 'brewing'].map(name => ({ name: '@meadcorner/' + name }));
  projects.push({ name: 'mead-corner' });
  projects.find(p => p.name === '@meadcorner/' + workspace).devDependencies = {
    [parent]: { version, dependencies: { glob: { version: '7.2.3' } } },
  };
  return projects;
}

test('accepts reviewed legacy paths and allows removal', () => {
  const projects = inventory();
  assert.equal(checkGlob(projects), 1);
  projects[0].devDependencies.rimraf.dependencies.glob.version = '14.0.6';
  assert.equal(checkGlob(projects), 0);
});

test('rejects changes in workspace, caller, version or inventory coverage', () => {
  for (const graph of [inventory('api'), inventory('web'), inventory('native', 'new'),
    inventory('native', 'rimraf', '3.0.3'), inventory().slice(1)]) {
    assert.throws(() => checkGlob(graph));
  }
  const graph = inventory();
  graph[0].devDependencies.rimraf.dependencies.glob.version = '7.2.2';
  assert.throws(() => checkGlob(graph));
});

test('checks direct, optional and aliased dependencies too', () => {
  const graph = inventory();
  graph[0].optionalDependencies = { alias: { name: 'glob', version: '7.2.3' } };
  assert.throws(() => checkGlob(graph));
});
