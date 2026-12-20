// Local operator check. Never log the input, which may contain encrypted values.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function verifyProject(project, repository) {
  assert.equal(project.link?.type, 'github');
  assert.equal(project.link.org + '/' + project.link.repo, repository);
  assert.equal(project.link.productionBranch, 'main');
  assert.equal(project.rootDirectory, 'apps/web');
  assert.equal(project.framework, 'vite');
  assert.equal(project.gitForkProtection, true);
  assert.ok(['all_except_custom_domains', 'all'].includes(project.ssoProtection?.deploymentType),
    'Review preview access protection');
}

export const keys = ['API_BASE_URL', ...['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID',
  'STORAGE_BUCKET', 'MESSAGING_SENDER_ID', 'APP_ID'].map(k => 'FIREBASE_' + k)];

export function verifyTargets({ envs }) {
  assert.ok(Array.isArray(envs), 'Missing environment metadata');
  for (const { key, target, gitBranch } of envs) {
    if (key.startsWith('VITE_FIREBASE_') || key === 'VITE_API_BASE_URL') {
      assert.ok(!gitBranch, 'Review branch-specific Firebase or API overrides');
      assert.ok(Array.isArray(target) && target.length === 1 &&
        ['production', 'preview'].includes(target[0]), 'Unexpected Firebase or API scope');
    }
  }
  for (const key of keys) {
    for (const scope of ['production', 'preview']) {
      const matches = envs.filter(e => e.key === 'VITE_' + key && !e.gitBranch && e.target.includes(scope));
      assert.equal(matches.length, 1, 'Expected one default ' + key + ' for ' + scope);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8').replace(/^\uFEFF/, ''));
    if (process.argv.includes('--project')) {
      const { repository } = JSON.parse(readFileSync(new URL('../../infra/official.json', import.meta.url)));
      verifyProject(input, repository);
      console.log('Vercel repository, project root, production branch and preview controls verified');
    } else {
      verifyTargets(input);
      console.log('Firebase and API environment scopes verified');
    }
  } catch {
    console.error('Hosting verification failed. Review project settings privately.');
    process.exitCode = 1;
  }
}
