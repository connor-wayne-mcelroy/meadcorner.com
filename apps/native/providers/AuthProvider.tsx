import { checkTestEmail } from '@/runtime';
import { queryClient } from '@/api/client';
import { getRemindersIfBatchExists } from '@/api/reminders';
import { AuthContext } from '@/contexts/AuthContext';
import { auth } from '@/firebaseConfig';
import {
  cancelOtherAccountsReminderNotifications,
  reconcileAllReminderNotifications,
} from '@/utils/reminderNotifications';
import {
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  User,
} from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

export const AuthContextProvider = ({ children }: { children: React.ReactNode }) => {
  const [{ user }, setSession] = useState<{ user: User | null }>({ user: null });
  const [loading, setLoading] = useState(true);
  const lastUid = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      // Query keys like ['me'] and ['batches'] are shared across accounts.
      // Drop their data before exposing a new identity to subscribers.
      const uid = firebaseUser?.uid ?? null;
      if (uid !== lastUid.current) {
        lastUid.current = uid;
        queryClient.clear();
        void cancelOtherAccountsReminderNotifications(uid);
      }
      setSession({ user: firebaseUser });
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Reminders may be done, moved or deleted (with their batch) on another
  // device. Bring this device's pending alerts in line when signed in and
  // whenever the app comes back.
  const uid = user?.uid;
  useEffect(() => {
    if (!uid) return;
    const reconcile = () => void reconcileAllReminderNotifications(getRemindersIfBatchExists);
    reconcile();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') reconcile();
    });
    return () => subscription.remove();
  }, [uid]);

  const signIn = async (email: string, password: string) => {
    checkTestEmail(email);
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUp = async (email: string, password: string) => {
    checkTestEmail(email);
    const credentials = await createUserWithEmailAndPassword(auth, email, password);
    if (credentials.user) {
      await sendEmailVerification(credentials.user);
      // Don't sign out the user - let them stay signed in to access verify-email page
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  const sendPasswordReset = async (email: string) => {
    checkTestEmail(email);
    await sendPasswordResetEmail(auth, email);
  };

  const refreshUser = async () => {
    if (!user) return;
    try {
      await user.reload();
      await user.getIdToken(true);
    } catch (error) {
      // Verification can be retried offline. Only terminate a revoked session.
      const code = error instanceof Error && 'code' in error ? error.code : null;
      if (
        auth.currentUser === user &&
        (code === 'auth/user-disabled' ||
          code === 'auth/user-not-found' ||
          code === 'auth/user-token-expired' ||
          code === 'auth/invalid-user-token')
      ) {
        await firebaseSignOut(auth);
        return;
      }
      throw error;
    }
    // Firebase mutates this instance in place. Spreading it loses prototype
    // methods needed for a second verification attempt.
    if (auth.currentUser === user) setSession({ user });
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, signIn, signUp, signOut, sendPasswordReset, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};
