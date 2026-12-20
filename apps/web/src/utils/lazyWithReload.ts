import { lazy, type ComponentType } from 'react';

const RELOADED_KEY = 'mc:chunk-reload';

// Screens are code-split, so a tab opened before a deploy asks for chunk files
// with the old hashes. Vercel rewrites the missing file to index.html and the
// import fails, which would put the app behind the error boundary. Reload once
// to pick up the new build instead; if the import still fails after that, it's
// a real error and goes to the boundary as usual.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithReload<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>) {
  return lazy(async () => {
    try {
      const module = await factory();
      safeSession(() => sessionStorage.removeItem(RELOADED_KEY));
      return module;
    } catch (error) {
      const alreadyReloaded = safeSession(() => sessionStorage.getItem(RELOADED_KEY)) === '1';
      if (alreadyReloaded) throw error;
      safeSession(() => sessionStorage.setItem(RELOADED_KEY, '1'));
      window.location.reload();
      // Keep suspending until the reload replaces the page.
      return new Promise<{ default: T }>(() => {});
    }
  });
}

function safeSession<R>(fn: () => R): R | undefined {
  try {
    return fn();
  } catch {
    return undefined;
  }
}
