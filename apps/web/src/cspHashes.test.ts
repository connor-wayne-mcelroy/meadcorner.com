import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The Content-Security-Policy in vercel.json allows index.html's inline
// scripts by hash. Editing one of those scripts changes its hash, so this
// fails until the policy is updated to match.
describe('vercel.json CSP', () => {
  it('lists a hash for every inline script in index.html', () => {
    // Vercel builds from the repository's LF line endings.
    const html = readFileSync('index.html', 'utf8').replace(/\r\n/g, '\n');
    const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
      ([, body]) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`,
    );
    expect(hashes.length).toBeGreaterThan(0);

    const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
      headers: { headers: { key: string; value: string }[] }[];
    };
    const policies = config.headers
      .flatMap((h) => h.headers)
      .filter((h) => h.key.startsWith('Content-Security-Policy'))
      .map((h) => h.value)
      .filter((v) => v.includes('script-src'));
    expect(policies.length).toBeGreaterThan(0);
    for (const policy of policies) {
      for (const hash of hashes) expect(policy).toContain(hash);
    }
  });
});

describe('CSP reporting destinations', () => {
  const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
    headers: {
      source: string;
      has?: { type: string; value: string }[];
      headers: { key: string; value: string }[];
    }[];
  };

  it.each([
    ['www.journal.example.test', 'production'],
    ['journal.example.test', 'production'],
    ['preview.journal.example.test', 'staging'],
    ['mead-corner-abc123def-sandbox-preview.vercel.app', 'staging'],
    ['mead-corner-git-topic-sandbox-preview.vercel.app', 'staging'],
    ['preview.journal.example.test.evil.com', ''],
    ['other.vercel.app', ''],
  ])('selects the right policy for %s', (host, environment) => {
    const policies = config.headers
      .filter(rule => rule.source === '/(.*)' && (!rule.has || rule.has.every(
        match => match.type === 'host' && new RegExp(match.value).test(host),
      )))
      .flatMap(rule => rule.headers)
      .filter(header => header.key === 'Content-Security-Policy-Report-Only');
    expect(policies).toHaveLength(environment ? 1 : 0);
    if (!environment) return;
    const api = 'https://mead-corner-api-' + environment + '.up.railway.example.test';
    const directives = policies[0].value.split('; ');
    expect(directives).toContain('report-uri ' + api + '/csp-report');
    const connections = directives.find(d => d.startsWith('connect-src '))!.split(' ');
    expect(connections.filter(url => url.includes('railway.example.test'))).toEqual([api]);
  });
});
