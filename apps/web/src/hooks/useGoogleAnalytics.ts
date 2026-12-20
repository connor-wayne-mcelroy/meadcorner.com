import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const id = 'G-0000000000';
const sites = new Set(['https://journal.example.test', 'https://www.journal.example.test']);
const pages = new Set([
  '/', '/tools', '/tools/abv-calculator', '/tools/brix-calculator',
  '/tools/backsweetening-calculator', '/tools/tosna30-calculator',
  '/tools/refractometer-correction-calculator',
  '/tools/og-calculator', '/tools/step-feed-calculator', '/tools/fortification-calculator',
]);

// The tag can observe browser history independently of our page_view calls.
// Don't load it at all on credential-bearing landings or unrecognized URLs.
export function publicPage(href: string): string | null {
  try {
    const url = new URL(href);
    if (!sites.has(url.origin) || !pages.has(url.pathname)) return null;
    if (url.href !== url.origin + url.pathname) return null;
    return url.pathname;
  } catch {
    return null;
  }
}

function analyticsContext(path: string) {
  return {
    page_location: window.location.origin + path,
    page_title: path,
    page_referrer: '',
  };
}

let previous: string | null = null;

export function recordPage() {
  const path = publicPage(window.location.href);
  window['ga-disable-G-0000000000'] = !path;
  if (!path || previous === path) {
    previous = path;
    return;
  }
  previous = path;
  if (!window.gtag) {
    window.dataLayer = [];
    window.gtag = function () {
      // gtag's queue uses the Arguments object to distinguish commands from data arrays.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', id, { send_page_view: false, ...analyticsContext(path) });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(script);
  }
  window.gtag('event', 'page_view', analyticsContext(path));
}

export function trackEvent(action: 'cta_click' | 'store_click', category: 'marketing', label: string) {
  const path = publicPage(window.location.href);
  if (!path || !window.gtag) return;
  if (!/^(hero|hero_calculators|pricing|closing|header|(app_store|google_play):(hero|footer))$/.test(label)) return;
  window.gtag('event', action, { event_category: category, event_label: label, ...analyticsContext(path) });
}

export function useGoogleAnalytics() {
  const location = useLocation();
  useEffect(recordPage, [location]);
}
