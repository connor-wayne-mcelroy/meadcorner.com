import { renderHook } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { AuthContext, type AuthContextType, useAuth } from './useAuth';
import React from 'react';

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const value: AuthContextType = {
    currentUser: null,
    loading: false,
    signIn: async () => {},
    signUp: async () => {},
    logout: async () => {},
    sendPasswordResetEmail: async () => {},
    confirmPasswordReset: async () => {},
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

describe('useAuth', () => {
  it('throws if used outside provider', () => {
    const { result } = renderHook(() => {
      try {
        useAuth();
        return 'no-error';
      } catch {
        return 'error';
      }
    });
    expect(result.current).toBe('error');
  });

  it('provides context value', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.loading).toBe(false);
  });
});
