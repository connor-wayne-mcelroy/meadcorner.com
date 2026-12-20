import { independent } from '../config/instance';
import { useEffect } from 'react';

export const SITE_ORIGIN = independent ? window.location.origin : 'https://www.journal.example.test';

interface PageMeta {
  title: string;
  description?: string;
  /** Path for the canonical URL and og:url, e.g. "/tools". Omit for none. */
  path?: string;
  /** Ask search engines not to index this page. */
  noindex?: boolean;
}

// Sets this page's title and metadata, and puts the shared defaults from
// index.html back when the page unmounts. Existing tags are updated in place
// rather than duplicated. The canonical link, og:url and robots tags exist only
// while a page asks for them: index.html is served for every URL, so a shared
// canonical there would point every page at the home page.
export function usePageMeta({ title, description, path, noindex }: PageMeta) {
  useEffect(() => {
    const restore: Array<() => void> = [];

    const previousTitle = document.title;
    document.title = title;
    restore.push(() => {
      document.title = previousTitle;
    });

    const setContent = (attr: 'name' | 'property', key: string, value: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (el) {
        const previous = el.content;
        el.content = value;
        restore.push(() => {
          el!.content = previous;
        });
      } else {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        el.content = value;
        document.head.appendChild(el);
        restore.push(() => el!.remove());
      }
    };

    setContent('property', 'og:title', title);
    setContent('name', 'twitter:title', title);
    if (description) {
      setContent('name', 'description', description);
      setContent('property', 'og:description', description);
      setContent('name', 'twitter:description', description);
    }
    if (path) {
      const url = SITE_ORIGIN + path;
      setContent('property', 'og:url', url);
      const link = document.createElement('link');
      link.rel = 'canonical';
      link.href = url;
      document.head.appendChild(link);
      restore.push(() => link.remove());
    }
    if (noindex) {
      setContent('name', 'robots', 'noindex');
    }

    return () => {
      restore.reverse().forEach((undo) => undo());
    };
  }, [title, description, path, noindex]);
}
