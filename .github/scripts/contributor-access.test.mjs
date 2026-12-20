import assert from 'node:assert/strict';
import test from 'node:test';
import { checkAccess } from './check-contributor-access.mjs';

function baseline() {
  return {
    repo: { visibility: 'private', default_branch: 'main', full_name: 'connor-wayne-mcelroy/meadcorner.com' },
    writers: ['connor-wayne-mcelroy'],
    invitations: 0,
    ruleset: { id: 42, enforcement: 'active', bypass_actors: [] },
    rules: [
      { type: 'pull_request', ruleset_id: 42 },
      {
        type: 'required_status_checks', ruleset_id: 42,
        parameters: {
          required_status_checks: ['gitleaks', 'dependencies', 'contribution-tests']
            .map(context => ({ context, integration_id: 15368 })),
        },
      },
    ],
    token: { default_workflow_permissions: 'read', can_approve_pull_request_reviews: false },
    forks: {
      run_workflows_from_fork_pull_requests: false,
      send_write_tokens_to_workflows: false,
      send_secrets_and_variables: false,
    },
    runners: 0,
    credentials: 0,
  };
}

test('private access baseline passes without an admin credential in CI', () => {
  checkAccess(baseline());
});

test('public mode requires separate review of all outside workflows and keeps the sole writer', () => {
  const s = baseline();
  s.repo.visibility = 'public';
  assert.throws(() => checkAccess(s, true));
  for (const approval_policy of ['first_time_contributors', 'first_time_contributors_new_to_github']) {
    assert.throws(() => checkAccess({ ...s, forks: { approval_policy } }, true));
  }
  s.forks = { approval_policy: 'all_external_contributors' };
  checkAccess(s, true);
  assert.throws(() => checkAccess(s));
  s.writers.push('second-writer');
  assert.throws(() => checkAccess(s, true));
});

test('fail closed when access, check provenance or fork settings change', () => {
  const changes = {
    public: s => { s.repo.visibility = 'public'; },
    redirect: s => { s.repo.full_name = 'someone/another-project'; },
    writer: s => s.writers.push('external'),
    invitation: s => { s.invitations = 1; },
    bypass: s => s.ruleset.bypass_actors.push({}),
    disabled: s => { s.ruleset.enforcement = 'disabled'; },
    directPush: s => s.rules.shift(),
    missingCheck: s => s.rules[1].parameters.required_status_checks.pop(),
    wrongApp: s => { s.rules[1].parameters.required_status_checks[2].integration_id = 123; },
    write: s => { s.token.default_workflow_permissions = 'write'; },
    botApproval: s => { s.token.can_approve_pull_request_reviews = true; },
    runner: s => { s.runners = 1; },
    credential: s => { s.credentials = 1; },
  };
  for (const key of Object.keys(baseline().forks)) {
    changes[key] = s => { s.forks[key] = true; };
  }
  for (const [name, change] of Object.entries(changes)) {
    const snapshot = baseline();
    change(snapshot);
    assert.throws(() => checkAccess(snapshot), assert.AssertionError, name);
  }
});
