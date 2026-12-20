import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keys, verifyProject, verifyTargets } from './check-hosting.mjs';

test('the web deployment must use the trusted project and protected previews', () => {
  const project = {
    link: { type: 'github', org: 'owner', repo: 'journal', productionBranch: 'main' },
    rootDirectory: 'apps/web', framework: 'vite', gitForkProtection: true,
    ssoProtection: { deploymentType: 'all_except_custom_domains' },
  };
  const verify = overrides => verifyProject({ ...project, ...overrides }, 'owner/journal');
  verify({});
  for (const overrides of [
    { link: { ...project.link, org: 'fork' } },
    { link: { ...project.link, productionBranch: 'dev' } },
    { gitForkProtection: false }, { ssoProtection: null }, { rootDirectory: '.' },
  ]) assert.throws(() => verify(overrides));
});

const envs = keys.flatMap(key => ['production', 'preview'].map(scope =>
  ({ key: 'VITE_' + key, target: [scope] })));

test('accept separate hosted defaults', () => verifyTargets({ envs }));
test('reject missing defaults and branch-only substitutes', () => {
  assert.throws(() => verifyTargets({ envs: envs.slice(1) }));
  assert.throws(() => verifyTargets({ envs: [...envs, { ...envs[0], gitBranch: 'feature' }] }));
  assert.throws(() => verifyTargets({ envs: [{ ...envs[0], gitBranch: 'feature' }, ...envs.slice(1)] }));
});
test('reject development reuse and cross-environment targets', () => {
  for (const scope of ['development', 'preview']) {
    assert.throws(() => verifyTargets({ envs: [...envs,
      { key: 'VITE_FIREBASE_MEASUREMENT_ID', target: ['production', scope] }] }));
  }
});
