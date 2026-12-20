import { Suspense } from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lazyWithReload } from './lazyWithReload';

describe('lazyWithReload', () => {
  const reload = vi.fn();

  beforeEach(() => {
    sessionStorage.clear();
    reload.mockReset();
    vi.stubGlobal('location', { ...window.location, reload });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('reloads once when a chunk fails to load', async () => {
    const Screen = lazyWithReload(() => Promise.reject(new Error('Failed to fetch dynamically imported module')));
    render(<Suspense fallback={<p>loading</p>}><Screen /></Suspense>);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(screen.getByText('loading')).toBeInTheDocument();
  });

  it('renders normally and clears the marker when the chunk loads', async () => {
    sessionStorage.setItem('mc:chunk-reload', '1');
    const Screen = lazyWithReload(() => Promise.resolve({ default: () => <p>screen</p> }));
    render(<Suspense fallback={null}><Screen /></Suspense>);
    expect(await screen.findByText('screen')).toBeInTheDocument();
    expect(sessionStorage.getItem('mc:chunk-reload')).toBeNull();
    expect(reload).not.toHaveBeenCalled();
  });
});
