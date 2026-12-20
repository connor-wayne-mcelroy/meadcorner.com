import { afterEach, describe, expect, it, vi } from 'vitest';
import { publicPage, recordPage, trackEvent } from './useGoogleAnalytics';

const site = 'https://www.journal.example.test';
describe('analytics privacy', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    '/scan/bearer', '/SCAN/bearer', '/%73can/private', '/reset-password?oobCode=secret',
    '/connect?external_auth_id=secret', '/signin?redirect=%2Fconnect%3Fexternal_auth_id%3Dsecret',
    '/u/name', '/batches/42', '/?code=secret', '/tools#secret', '/tools?unknown=x',
  ])('never loads the tag or sends events for %s', path => {
    const browser = { location: new URL(site + path), gtag: undefined };
    vi.stubGlobal('window', browser);
    recordPage();
    expect(browser.gtag).toBeUndefined();
    const gtag = vi.fn();
    vi.stubGlobal('window', { ...browser, gtag });
    recordPage();
    trackEvent('cta_click', 'marketing', 'hero');
    expect(gtag).not.toHaveBeenCalled();
  });

  it('accepts only known production pages', () => {
    expect(publicPage(site + '/tools')).toBe('/tools');
    expect(publicPage('https://journal.example.test/')).toBe('/');
    expect(publicPage('https://preview.vercel.app/')).toBeNull();
    expect(publicPage('http://127.0.0.1:5180/')).toBeNull();
    expect(publicPage('https://journal.example.test.example.test/')).toBeNull();
  });

  it('keeps marketing events without arbitrary labels, titles or referrers', () => {
    const gtag = vi.fn();
    vi.stubGlobal('window', { location: new URL(site), gtag });
    recordPage();
    trackEvent('cta_click', 'marketing', 'hero');
    trackEvent('store_click', 'marketing', 'app_store:private-input');
    expect(gtag).toHaveBeenCalledTimes(2);
    expect(gtag).toHaveBeenCalledWith('event', 'page_view', {
      page_location: site + '/', page_title: '/', page_referrer: '',
    });
  });
});
