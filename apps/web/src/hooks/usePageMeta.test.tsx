import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { usePageMeta } from './usePageMeta';

const meta = (selector: string) => document.head.querySelectorAll<HTMLMetaElement>(selector);

describe('usePageMeta', () => {
  beforeEach(() => {
    // Mirrors the defaults in index.html.
    document.head.innerHTML = `
      <meta name="description" content="Default description" />
      <meta property="og:title" content="Default title" />
      <meta property="og:description" content="Default description" />
    `;
    document.title = 'Default title';
  });

  it('updates tags in place and restores them on unmount', () => {
    const { unmount } = renderHook(() =>
      usePageMeta({ title: 'ABV | Batch Journal', description: 'ABV calc', path: '/tools/abv-calculator' }),
    );

    expect(document.title).toBe('ABV | Batch Journal');
    expect(meta('meta[name="description"]')).toHaveLength(1);
    expect(meta('meta[name="description"]')[0].content).toBe('ABV calc');
    expect(meta('meta[property="og:title"]')[0].content).toBe('ABV | Batch Journal');
    expect(meta('meta[property="og:url"]')[0].content).toBe('https://www.journal.example.test/tools/abv-calculator');
    const canonical = document.head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]');
    expect(canonical).toHaveLength(1);
    expect(canonical[0].href).toBe('https://www.journal.example.test/tools/abv-calculator');

    unmount();

    expect(document.title).toBe('Default title');
    expect(meta('meta[name="description"]')[0].content).toBe('Default description');
    expect(meta('meta[property="og:url"]')).toHaveLength(0);
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(0);
  });

  it('adds noindex only while the page is mounted, and no canonical without a path', () => {
    const { unmount } = renderHook(() => usePageMeta({ title: 'Sign in', noindex: true }));
    expect(meta('meta[name="robots"]')[0].content).toBe('noindex');
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(0);
    unmount();
    expect(meta('meta[name="robots"]')).toHaveLength(0);
  });

  it('never leaves two canonicals when one page replaces another', () => {
    const { rerender, unmount } = renderHook((props: { path: string }) => usePageMeta({ title: 't', path: props.path }), {
      initialProps: { path: '/tools' },
    });
    rerender({ path: '/tools/og-calculator' });
    const links = document.head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]');
    expect(links).toHaveLength(1);
    expect(links[0].href).toBe('https://www.journal.example.test/tools/og-calculator');
    unmount();
  });
});
