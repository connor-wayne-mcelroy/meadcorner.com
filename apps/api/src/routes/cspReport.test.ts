import { afterEach, describe, expect, it, vi } from 'vitest';
import cspReportRouter from './cspReport.js';

function post(body: string, type = 'application/csp-report') {
  return cspReportRouter.request('/', { method: 'POST', headers: { 'Content-Type': type }, body });
}

describe('CSP report endpoint', () => {
  afterEach(() => vi.restoreAllMocks());

  it('logs a legacy report without the query string', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await post(JSON.stringify({
      'csp-report': {
        'document-uri': 'https://www.journal.example.test/connect?external_auth_id=secret',
        'effective-directive': 'script-src-elem',
        'blocked-uri': 'https://evil.example/x.js?token=abc',
        disposition: 'report',
      },
    }));
    expect(res.status).toBe(204);
    expect(warn).toHaveBeenCalledWith('[CSP] report script-src-elem blocked=https://evil.example page=https://www.journal.example.test');
  });

  it('logs Reporting API reports', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await post(JSON.stringify([
      { type: 'csp-violation', body: { documentURL: 'https://www.journal.example.test/', effectiveDirective: 'connect-src', blockedURL: 'https://x.example/api', disposition: 'report' } },
      { type: 'deprecation', body: {} },
    ]), 'application/reports+json');
    expect(res.status).toBe(204);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('omits private paths, data, malformed URLs and invalid directive values', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await post(JSON.stringify([
      { type: 'csp-violation', body: {
        documentURL: 'https://www.journal.example.test/scan/private?code=secret',
        blockedURL: 'https://storage.example/user_uploads/private',
        effectiveDirective: 'img-src', disposition: 'enforce',
      } },
      { type: 'csp-violation', body: {
        documentURL: '/scan/private', blockedURL: 'data:text/plain,secret',
        effectiveDirective: 'script-src\nsecret', disposition: 'unexpected',
      } },
    ]));
    expect(warn.mock.calls).toEqual([
      ['[CSP] enforce img-src blocked=https://storage.example page=https://www.journal.example.test'],
      ['[CSP] report ? blocked=data: page=?'],
    ]);
  });

  it('rejects junk and oversized bodies', async () => {
    expect((await post('not json')).status).toBe(400);
    const big = 'x'.repeat(17 * 1024);
    const res = await cspReportRouter.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/csp-report', 'Content-Length': String(big.length) },
      body: big,
    });
    expect(res.status).toBe(413);
  });
});
