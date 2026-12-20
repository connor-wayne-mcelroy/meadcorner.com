import { lazyWithReload } from '../utils/lazyWithReload';
import { useAuth } from '../hooks/useAuth';
import { ProtectedRoute } from '../pages/auth/ProtectedRoute';
import { LandingPage } from '../pages/landing/LandingPage';

const Batches = lazyWithReload(() => import('../pages/batches').then((m) => ({ default: m.Batches })));

// "/" is the landing page for visitors and the batch list for everyone signed
// in (ProtectedRoute still sends unverified users to /verify-email).
export function HomeRoute() {
  const { currentUser } = useAuth();
  if (!currentUser) {
    return <LandingPage />;
  }
  return (
    <ProtectedRoute>
      <Batches />
    </ProtectedRoute>
  );
}
