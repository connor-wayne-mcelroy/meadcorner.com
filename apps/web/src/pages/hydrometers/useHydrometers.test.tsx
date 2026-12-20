import type { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';

let currentUid: string | null = 'user-a';

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ currentUser: currentUid ? { uid: currentUid } : null }),
}));

const setupFor = (uid: string) => ({
  urls: {
    rapt: `https://api.test/hooks/rapt/${uid}`,
    tilt: `https://api.test/hooks/tilt/${uid}`,
    custom: `https://api.test/hooks/custom/${uid}`,
  },
  lastRejectionAt: null,
  lastRejectionReason: null,
});

vi.mock('../../api/hydrometers', () => ({
  getHydrometerSetup: vi.fn(() => Promise.resolve(setupFor(currentUid ?? 'nobody'))),
  getHydrometers: vi.fn(() => Promise.resolve([])),
}));

import { getHydrometerSetup } from '../../api/hydrometers';
import { useHydrometerSetup } from './useHydrometers';

function wrapperWith(client: QueryClient) {
  return function QueryWrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe('useHydrometerSetup', () => {
  beforeEach(() => {
    currentUid = 'user-a';
    vi.clearAllMocks();
  });

  it("never shows the previous user's private URL after a user switch", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result, rerender } = renderHook(() => useHydrometerSetup(), { wrapper: wrapperWith(client) });
    await waitFor(() => expect(result.current.data?.urls.rapt).toBe('https://api.test/hooks/rapt/user-a'));

    // User A signs out and user B signs in on the same tab and QueryClient.
    let resolveB: (value: ReturnType<typeof setupFor>) => void = () => {};
    vi.mocked(getHydrometerSetup).mockImplementationOnce(() => new Promise((resolve) => { resolveB = resolve; }));
    currentUid = 'user-b';
    rerender();

    // While B's request is in flight, nothing from A is rendered.
    expect(result.current.data).toBeUndefined();
    resolveB(setupFor('user-b'));
    await waitFor(() => expect(result.current.data?.urls.rapt).toBe('https://api.test/hooks/rapt/user-b'));
  });

  it('does not fetch while signed out', () => {
    currentUid = null;
    const client = new QueryClient();
    const { result } = renderHook(() => useHydrometerSetup(), { wrapper: wrapperWith(client) });
    expect(result.current.fetchStatus).toBe('idle');
    expect(getHydrometerSetup).not.toHaveBeenCalled();
  });
});
