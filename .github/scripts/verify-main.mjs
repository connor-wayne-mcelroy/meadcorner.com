import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { changes } from './release-impact.mjs';

const { repository: repo, webOrigin, apiOrigin, railway } = JSON.parse(
  readFileSync(new URL('../../infra/official.json', import.meta.url), 'utf8')
);

export function hasMerge(pulls, sha) {
  return pulls.some(pr => pr.merged_at && pr.merge_commit_sha === sha &&
    pr.base.ref === 'main' && pr.base.repo.full_name === repo);
}

// GitHub's combined status collapses staging and production under one context.
// Individual statuses are newest first. Never accept an older green deployment
// while a newer production attempt is pending or failed.
export function deployed(statuses, apiChanged = true) {
  const web = statuses.find(s => s.context === 'Vercel' && s.creator?.login === 'vercel[bot]');
  const api = statuses.find(s => {
    if (s.context !== railway.context || s.creator?.login !== 'railway-app[bot]' || !URL.canParse(s.target_url)) return false;
    const target = new URL(s.target_url);
    if (target.origin + target.pathname !== railway.serviceUrl) return false;
    const env = target.searchParams.get('environmentId');
    if (env) return env === railway.productionEnvironment;
    // Railway's skip has no environment ID. Only accept it for an unrelated diff.
    return !apiChanged && s.target_url === railway.serviceUrl &&
      s.description === 'No deployment needed - watched paths not modified';
  });
  for (const entry of [web, api]) {
    if (entry) assert.ok(!['failure', 'error'].includes(entry.state), entry.context + ' deployment failed');
  }
  return web?.state === 'success' && api?.state === 'success';
}

export function checkHeaders(headers, path = '/') {
  const directives = headers.get('content-security-policy')?.split(';').map(s => s.trim()) ?? [];
  for (const key of ['frame-ancestors', 'object-src', 'base-uri']) {
    assert.equal(directives.find(s => s.startsWith(key + ' ')), key + " 'none'");
  }
  assert.equal(headers.get('referrer-policy'), path === '/connect' ? 'no-referrer' : 'strict-origin');
  assert.equal(headers.get('x-frame-options'), 'DENY');
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  const permissions = headers.get('permissions-policy')?.split(',').map(s => s.trim()) ?? [];
  for (const feature of ['camera', 'microphone', 'geolocation']) {
    assert.ok(permissions.includes(feature + '=()'), 'Missing restriction for ' + feature);
  }
  const hsts = headers.get('strict-transport-security')?.match(/^max-age=(\d+)(?:;|$)/i);
  assert.ok(hsts && Number(hsts[1]) >= 31536000, 'Expected at least a year of HSTS');
  const report = headers.get('content-security-policy-report-only')?.split(';').map(s => s.trim()) ?? [];
  assert.equal(report.find(s => s.startsWith('report-uri ')),
    'report-uri ' + apiOrigin + '/csp-report');
}

async function get(url) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, url + ' unavailable');
  return response;
}

async function verify() {
  const sha = process.env.GITHUB_SHA;
  assert.equal(process.env.GITHUB_REPOSITORY, repo);
  assert.match(sha, /^[0-9a-f]{40}$/);
  const before = process.env.BEFORE_SHA;
  assert.match(before, /^[0-9a-f]{40}$/);
  const { api: apiChanged } = changes(before, sha);
  const read = path => JSON.parse(execFileSync('gh', ['api', 'repos/' + repo + '/commits/' + sha + path],
    { encoding: 'utf8', timeout: 20000, maxBuffer: 8 * 1024 * 1024 }));
  for (let i = 0; !hasMerge(read('/pulls'), sha); i++) {
    assert.ok(i < 4, 'No merged PR for this main tip. Check for a direct push.');
    await delay(10000);
  }
  console.log('Confirmed merged PR for', sha);
  for (let i = 0; ; i++) {
    const statuses = read('/statuses?per_page=100');
    if (deployed(statuses, apiChanged)) {
      console.log('Provider checks passed. API deployment required:', apiChanged);
      break;
    }
    assert.ok(i < 40, 'Timed out waiting for production statuses');
    await delay(15000);
  }
  for (const path of ['/', '/connect']) {
    const page = await get(webOrigin + path);
    try {
      checkHeaders(page.headers, path);
    } finally {
      await page.body?.cancel();
    }
  }
  const units = await (await get(apiOrigin + '/api/units')).json();
  assert.ok(Array.isArray(units) && units.length > 0 && units.every(u => typeof u.name === 'string'));
  console.log('Homepage and connection page policies and public units response passed');
}

if (process.argv.includes('--verify')) await verify();
