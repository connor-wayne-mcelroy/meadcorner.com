import { apiUrl } from '@/runtime';
import { auth } from '@/firebaseConfig';
import { QueryCache, QueryClient } from '@tanstack/react-query';
import { create } from 'axios';
import { router } from 'expo-router';
import { Alert } from 'react-native';

export const api = create({
  baseURL: apiUrl,
  headers: {
    'Content-Type': 'application/json',
  },
});

// A slow response from a previous session must never sign out its replacement.
const requestUsers = new WeakMap<object, typeof auth.currentUser>();

api.interceptors.request.use(async (config) => {
  const currentUser = auth.currentUser;
  requestUsers.set(config, currentUser);

  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    } catch {
      // If the user account has been deleted or token is expired,
      // don't add the Authorization header and let the request proceed
      // The server will handle the missing/invalid token appropriately
    }
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected error occurred';

    const sameUser = requestUsers.get(error.config) === auth.currentUser;
    if (sameUser && status === 401) {
      // A 401 means the token was missing, invalid, or revoked (e.g. after an
      // email change) — the session can't recover. Clear the stale Firebase user
      // so the sign-in stack (guarded on !user) is actually reachable.
      auth.signOut().catch(() => {});
      router.replace('/sign-in');
    } else if (sameUser && status === 403) {
      router.replace('/sign-in');
    }

    return Promise.reject(new Error(message));
  }
);

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (err: unknown, query) => {
      // Background-polled queries (e.g. hydrometer readings) show their own
      // inline error state; an alert per failed poll would be noise.
      if (query.meta?.silentErrors) return;
      // Queries refreshed on screen focus keep showing their cached data when
      // a refresh fails; only a failed first load needs the alert.
      if (query.meta?.silentRefreshErrors && query.state.data !== undefined) return;

      const errorMessage =
        err instanceof Error ? err.message : 'Unable to load data. Please try again.';

      // Don't show alerts for Firebase auth errors that occur during account deletion
      if (
        errorMessage.includes('auth/user-token-expired') ||
        errorMessage.includes('auth/user-not-found') ||
        errorMessage.includes('auth/user-disabled')
      ) {
        return;
      }

      Alert.alert('Error', errorMessage);
    },
  }),
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: Infinity,
    },
  },
});
