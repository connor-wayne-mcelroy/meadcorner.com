// Run manually from a trusted checkout. Never give a PR runner an admin token.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const { repository } = JSON.parse(readFileSync(new URL('../../infra/official.json', import.meta.url), 'utf8'));
const owner = 'connor-wayne-mcelroy';
const upstream = 'repos/' + repository;
const actionsApp = 15368;

export function checkAccess(snapshot, publicMode = false) {
  const { repo, writers, invitations, ruleset, rules, token, forks, runners, credentials } = snapshot;
  assert.equal(repo.visibility, publicMode ? 'public' : 'private', 'Unexpected repository visibility');
  assert.equal(repo.full_name, repository, 'Check the configured repository and any redirects');
  assert.equal(repo.default_branch, 'main');
  assert.ok(writers.length === 1 && writers[0] === owner, 'Review additional writers');
  assert.equal(invitations, 0, 'Review pending invitations');
  assert.ok(ruleset.enforcement === 'active' && ruleset.bypass_actors.length === 0,
    'Expected active rules with no bypass');
  const main = rules.filter(rule => rule.ruleset_id === ruleset.id);
  assert.ok(main.some(rule => rule.type === 'pull_request'), 'Missing PR requirement');
  const checks = main.find(rule => rule.type === 'required_status_checks')?.parameters.required_status_checks;
  for (const name of ['dependencies', 'gitleaks', 'contribution-tests']) {
    assert.ok(checks?.some(check => check.context === name && check.integration_id === actionsApp),
      'Missing GitHub Actions requirement for ' + name);
  }
  assert.equal(token.default_workflow_permissions, 'read');
  assert.equal(token.can_approve_pull_request_reviews, false);
  if (publicMode) {
    assert.equal(forks.approval_policy, 'all_external_contributors',
      'Review outside workflow runs before allowing them to execute');
  } else {
    assert.equal(forks.run_workflows_from_fork_pull_requests, false);
    assert.equal(forks.send_write_tokens_to_workflows, false);
    assert.equal(forks.send_secrets_and_variables, false);
  }
  assert.equal(runners, 0, 'Review self-hosted runners');
  assert.equal(credentials, 0, 'Review Actions secrets and variables');
}

function read(path, options = []) {
  return JSON.parse(execFileSync('gh', ['api', '--method', 'GET', upstream + path, ...options],
    { encoding: 'utf8' }));
}

function inspect() {
  const publicMode = process.argv.includes('--public');
  const list = path => read(path + '?per_page=100', ['--paginate', '--slurp']).flat();
  const rules = read('/rules/branches/main');
  const id = rules.find(rule => rule.type === 'required_status_checks')?.ruleset_id;
  assert.ok(Number.isInteger(id), 'No effective required checks on main');
  const environments = read('/environments?per_page=100');
  assert.equal(environments.environments.length, environments.total_count, 'Incomplete environment list');
  const scopes = ['/actions', ...environments.environments.map(e => '/environments/' + encodeURIComponent(e.name))];
  const credentials = scopes.reduce((n, path) =>
    n + read(path + '/secrets').total_count + read(path + '/variables').total_count, 0);
  checkAccess({
    repo: read(''),
    writers: list('/collaborators').filter(c => c.permissions.push).map(c => c.login),
    invitations: list('/invitations').length,
    ruleset: read('/rulesets/' + id),
    rules,
    token: read('/actions/permissions/workflow'),
    forks: read(publicMode ? '/actions/permissions/fork-pr-contributor-approval'
      : '/actions/permissions/fork-pr-workflows-private-repos'),
    runners: read('/actions/runners').total_count,
    credentials,
  }, publicMode);
  console.log('GitHub access settings passed. Provider and external fork tests are separate.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) inspect();
