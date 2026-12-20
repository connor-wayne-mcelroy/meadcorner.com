import { act, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

let emitAuth: (user: { uid: string } | null) => void = () => {};

vi.mock('../firebase', () => ({ auth: {} }));
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth: unknown, cb: (user: { uid: string } | null) => void) => {
    emitAuth = cb;
    return () => {};
  },
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  sendEmailVerification: vi.fn(),
  signOut: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  confirmPasswordReset: vi.fn(),
}));

import { AuthProvider } from './AuthContext';

function setup() {
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <div />
      </AuthProvider>
    </QueryClientProvider>,
  );
  return client;
}

describe('AuthProvider', () => {
  it('keeps the cache on the first auth resolve', () => {
    const client = setup();
    client.setQueryData(['units'], ['gallons']);
    act(() => emitAuth({ uid: 'a' }));
    expect(client.getQueryData(['units'])).toEqual(['gallons']);
  });

  it('drops cached data when the user signs out or the account changes', () => {
    const client = setup();
    act(() => emitAuth({ uid: 'a' }));
    client.setQueryData(['me'], { id: 'a' });

    act(() => emitAuth({ uid: 'a' })); // token refresh, same user
    expect(client.getQueryData(['me'])).toEqual({ id: 'a' });

    act(() => emitAuth(null));
    expect(client.getQueryData(['me'])).toBeUndefined();

    client.setQueryData(['me'], { id: 'stale' });
    act(() => emitAuth({ uid: 'b' }));
    expect(client.getQueryData(['me'])).toBeUndefined();
  });
});
