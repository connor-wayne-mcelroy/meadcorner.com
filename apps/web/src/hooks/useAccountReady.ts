import { useAuth } from './useAuth';

// True when the visitor can use account-backed endpoints. The API answers 403
// to a signed-in user whose email isn't verified, and both API clients turn a
// 401/403 into a redirect to sign-in, so pages that are open to everyone (the
// calculators) must not make a protected request unless this is true.
export function useAccountReady(): boolean {
  const { currentUser } = useAuth();
  return !!currentUser && currentUser.emailVerified;
}
