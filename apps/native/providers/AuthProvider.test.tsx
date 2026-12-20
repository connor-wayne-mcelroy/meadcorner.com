import { signOut } from 'firebase/auth';
import { act, renderHook } from '@testing-library/react-native';
import { useAuthContext } from '@/hooks/useAuthContext';
import { queryClient } from '@/api/client';
import { AuthContextProvider } from './AuthProvider';

class TestUser {
  constructor(readonly uid: string) {}
  async reload() {}
  async getIdToken() {
    return 'token';
  }
}
let mockNotify: (user: TestUser | null) => void;
const mockAuth: { currentUser: TestUser | null } = { currentUser: null };
jest.mock('@/firebaseConfig', () => ({
  get auth() {
    return mockAuth;
  },
}));
jest.mock('firebase/auth', () => ({
  signOut: jest.fn(),
  onAuthStateChanged: (_: unknown, notify: typeof mockNotify) => {
    mockNotify = notify;
    return jest.fn();
  },
}));
jest.mock('@/api/client', () => ({
  queryClient: new (jest.requireActual('@tanstack/react-query').QueryClient)(),
}));
jest.mock('@/api/reminders', () => ({}));
jest.mock('@/utils/reminderNotifications', () => ({
  cancelOtherAccountsReminderNotifications: jest.fn(),
  reconcileAllReminderNotifications: jest.fn(),
}));

function notify(user: TestUser | null) {
  act(() => {
    mockAuth.currentUser = user;
    mockNotify(user);
  });
}

it('retains data on a same-user notification and clears it on account changes and sign-out', () => {
  renderHook(useAuthContext, { wrapper: AuthContextProvider });
  notify(new TestUser('a'));
  queryClient.setQueryData(['me'], { name: 'A' });
  notify(new TestUser('a'));
  expect(queryClient.getQueryData(['me'])).toEqual({ name: 'A' });
  notify(new TestUser('b'));
  expect(queryClient.getQueryData(['me'])).toBeUndefined();
  queryClient.setQueryData(['batches'], [1]);
  notify(null);
  expect(queryClient.getQueryData(['batches'])).toBeUndefined();
});
it('can check verification twice and keeps the session on a temporary network error', async () => {
  const { result } = renderHook(useAuthContext, { wrapper: AuthContextProvider });
  const user = new TestUser('a');
  notify(user);
  await act(async () => {
    await result.current.refreshUser();
  });
  await act(async () => {
    await result.current.refreshUser();
  });
  jest.spyOn(user, 'reload').mockRejectedValueOnce(new Error('offline'));
  await expect(result.current.refreshUser()).rejects.toThrow('offline');
  expect(result.current.user).toBe(user);
  expect(signOut).not.toHaveBeenCalled();
});

it('signs out a revoked user but never signs out the replacement account', async () => {
  const { result } = renderHook(useAuthContext, { wrapper: AuthContextProvider });
  const user = new TestUser('expired');
  const error = Object.assign(new Error('revoked'), { code: 'auth/user-disabled' });
  jest.spyOn(user, 'reload').mockRejectedValue(error);
  notify(user);
  const refresh = result.current.refreshUser;
  await refresh();
  expect(signOut).toHaveBeenCalledTimes(1);
  notify(new TestUser('replacement'));
  await expect(refresh()).rejects.toThrow('revoked');
  expect(signOut).toHaveBeenCalledTimes(1);
});
