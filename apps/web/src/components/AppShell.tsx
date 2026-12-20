import { lazyWithReload } from '../utils/lazyWithReload';
import { PublicLayout } from './public/PublicLayout';
import { useAccountReady } from '../hooks/useAccountReady';

const Layout = lazyWithReload(() => import('./Layout').then((m) => ({ default: m.Layout })));

// The frame around pages that both visitors and signed-in users can open (the
// home route and the calculators). Verified accounts get the app's drawer
// layout; everyone else, including signed-in users who haven't verified their
// email, gets the public header and footer. AuthProvider renders nothing until
// Firebase has resolved, so this never sees a half-loaded auth state.
export function AppShell() {
  const accountReady = useAccountReady();
  return accountReady ? <Layout /> : <PublicLayout />;
}
