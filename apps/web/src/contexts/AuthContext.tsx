import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  confirmPasswordReset,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { auth } from '../firebase';
import type { AuthContextType } from '../hooks/useAuth';
import { AuthContext } from '../hooks/useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  // undefined until Firebase first resolves; then the signed-in UID or null.
  const lastUid = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
      const uid = user?.uid ?? null;
      if (uid !== lastUid.current) {
        if (lastUid.current === undefined) {
          // Reminder lists hold the user's own text: don't show one account's
          // to the next on a shared browser.
          queryClient.removeQueries({ queryKey: ['reminders'] });
        } else {
          // Queries never go stale (staleTime: Infinity), and signed-out
          // visitors now browse the public pages in the same tab as the app.
          // Drop every cached query when the account changes so the previous
          // session's data (['me'], ['batches'], reminders, ...) can't render
          // for the next one.
          queryClient.clear();
        }
        lastUid.current = uid;
      }
    });

    return unsubscribe;
  }, [queryClient]);

  async function signIn(email: string, password: string) {
    await signInWithEmailAndPassword(auth, email, password);
  }

  async function signUp(email: string, password: string) {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    await sendEmailVerification(user);
  }

  async function logout() {
    await signOut(auth);
  }

  async function sendPasswordResetEmailHandler(email: string) {
    await sendPasswordResetEmail(auth, email);
  }

  async function confirmPasswordResetHandler(oobCode: string, newPassword: string) {
    await confirmPasswordReset(auth, oobCode, newPassword);
  }

  const value: AuthContextType = {
    currentUser,
    loading,
    signIn,
    signUp,
    logout,
    sendPasswordResetEmail: sendPasswordResetEmailHandler,
    confirmPasswordReset: confirmPasswordResetHandler,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
