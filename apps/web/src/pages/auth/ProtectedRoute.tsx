import { Fragment } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowUnverified?: boolean;
}

export function ProtectedRoute({ children, allowUnverified = false }: ProtectedRouteProps) {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!currentUser) {
    return <Navigate to="/signin" />;
  }

  if (!allowUnverified && !currentUser.emailVerified) {
    return <Navigate to="/verify-email" />;
  }

  // Reset account-specific screen state without remounting the router during sign-in.
  return <Fragment key={currentUser.uid}>{children}</Fragment>;
}
