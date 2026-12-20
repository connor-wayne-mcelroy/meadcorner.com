import { independent } from './config/instance';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ScrollToTopOnNavigate } from './hooks/useScrollToTopOnNavigate';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './api/queryClient';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './pages/auth/ProtectedRoute';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { meadTheme } from './theme/meadTheme';
import { NotFound } from './pages/NotFound';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useGoogleAnalytics } from './hooks/useGoogleAnalytics';
import { lazyWithReload } from './utils/lazyWithReload';
import { AppShell } from './components/AppShell';
import { SuspenseOutlet } from './components/SuspenseOutlet';
import { HomeRoute } from './components/HomeRoute';

// Screens load on demand so the landing page doesn't download the whole app.
const AuthPage = lazyWithReload(() => import('./pages/auth/AuthPage').then((m) => ({ default: m.AuthPage })));
const BatchDetails = lazyWithReload(() => import('./pages/batch-details').then((m) => ({ default: m.BatchDetails })));
const Ingredients = lazyWithReload(() => import('./pages/ingredients').then((m) => ({ default: m.Ingredients })));
const SupportPage = lazyWithReload(() => import('./pages/SupportPage'));
const McpPage = lazyWithReload(() => import('./pages/McpPage'));
const Tools = lazyWithReload(() => import('./pages/tools').then((m) => ({ default: m.Tools })));
const ABVCalculatorPage = lazyWithReload(() => import('./pages/tools/ABVCalculatorPage').then((m) => ({ default: m.ABVCalculatorPage })));
const BrixCalculatorPage = lazyWithReload(() => import('./pages/tools/BrixCalculatorPage').then((m) => ({ default: m.BrixCalculatorPage })));
const BacksweeteningCalculatorPage = lazyWithReload(() => import('./pages/tools/BacksweeteningCalculatorPage').then((m) => ({ default: m.BacksweeteningCalculatorPage })));
const TOSNA30CalculatorPage = lazyWithReload(() => import('./pages/tools/TOSNA30CalculatorPage').then((m) => ({ default: m.TOSNA30CalculatorPage })));
const RefractometerCorrectionCalculatorPage = lazyWithReload(() => import('./pages/tools/RefractometerCorrectionCalculatorPage').then((m) => ({ default: m.RefractometerCorrectionCalculatorPage })));
const OGCalculatorPage = lazyWithReload(() => import('./pages/tools/OGCalculatorPage').then((m) => ({ default: m.OGCalculatorPage })));
const StepFeedCalculatorPage = lazyWithReload(() => import('./pages/tools/StepFeedCalculatorPage').then((m) => ({ default: m.StepFeedCalculatorPage })));
const FortificationCalculatorPage = lazyWithReload(() => import('./pages/tools/FortificationCalculatorPage').then((m) => ({ default: m.FortificationCalculatorPage })));
const ShareBatchView = lazyWithReload(() => import('./pages/sharebatchview').then((m) => ({ default: m.ShareBatchView })));
const PublicProfilePage = lazyWithReload(() => import('./pages/profile'));
const AddRecipe = lazyWithReload(() => import('./pages/add-recipe').then((m) => ({ default: m.AddRecipe })));
const AccountPage = lazyWithReload(() => import('./pages/account'));
const ConnectPage = lazyWithReload(() => import('./pages/connect').then((m) => ({ default: m.ConnectPage })));
const VerifyEmailPage = lazyWithReload(() => import('./pages/verify-email'));
const InsightsPage = lazyWithReload(() => import('./pages/insights').then((m) => ({ default: m.InsightsPage })));
const MagicTags = lazyWithReload(() => import('./pages/magic-tags').then((m) => ({ default: m.MagicTags })));
const Labels = lazyWithReload(() => import('./pages/labels').then((m) => ({ default: m.Labels })));
const AffiliateLinksPage = lazyWithReload(() => import('./pages/affiliate-links').then((m) => ({ default: m.AffiliateLinksPage })));
const ScanLandingPage = lazyWithReload(() => import('./pages/scan/[token]').then((m) => ({ default: m.ScanLandingPage })));
const ResetPasswordPage = lazyWithReload(() => import('./pages/reset-password').then((m) => ({ default: m.ResetPasswordPage })));
const FeedbackPage = lazyWithReload(() => import('./pages/feedback').then((m) => ({ default: m.FeedbackPage })));
const CommunityScreen = lazyWithReload(() => import('./pages/community'));
const PublicBatchDetails = lazyWithReload(() => import('./pages/community/PublicBatchDetails').then((m) => ({ default: m.PublicBatchDetails })));
const HydrometersPage = lazyWithReload(() => import('./pages/hydrometers').then((m) => ({ default: m.HydrometersPage })));

// Wrapper component to handle Google Analytics
function GoogleAnalyticsWrapper({ children }: { children: React.ReactNode }) {
  useGoogleAnalytics(); // This will automatically track page views
  return <>{children}</>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeProvider theme={meadTheme}>
          <CssBaseline />
          <Router>
            <ScrollToTopOnNavigate />
            <GoogleAnalyticsWrapper>
              <ErrorBoundary>
              <SuspenseOutlet>
              <Routes>
                <Route path="/auth" element={<AuthPage defaultMode="signin" />} />
                <Route path="/signin" element={<AuthPage defaultMode="signin" />} />
                <Route path="/signup" element={<AuthPage defaultMode="signup" />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/verify-email" element={
                  <ProtectedRoute allowUnverified>
                    <VerifyEmailPage />
                  </ProtectedRoute>
                } />
                {/* AI-app sign-in hand-off (docs/plans/mcp-server.md). Signs in by itself
                    so it can bring the user back here with the one-time id intact. */}
                {!independent && <Route path="/connect" element={<ConnectPage />} />}
                <Route path="/share/batch/:id" element={<ShareBatchView />} />
                <Route path="/u/:username" element={<PublicProfilePage />} />
                <Route path="/scan/:token" element={<ScanLandingPage />} />
                <Route element={<AppShell />}>
                  <Route path="/" element={<HomeRoute />} />
                  <Route path="/batches/:id" element={
                    <ProtectedRoute>
                      <BatchDetails />
                    </ProtectedRoute>
                  } />
                  <Route path="/batches/:id/recipe" element={
                    <ProtectedRoute>
                      <AddRecipe />
                    </ProtectedRoute>
                  } />
                  <Route path="/ingredients" element={
                    <ProtectedRoute>
                      <Ingredients />
                    </ProtectedRoute>
                  } />
                  {!independent && <Route path="/support" element={<SupportPage />} />}
                  {!independent && <Route path="/mcp" element={<McpPage />} />}
                  <Route path="/tools" element={<Tools />} />
                  <Route path="/tools/abv-calculator" element={<ABVCalculatorPage />} />
                  <Route path="/tools/brix-calculator" element={<BrixCalculatorPage />} />
                  <Route path="/tools/backsweetening-calculator" element={<BacksweeteningCalculatorPage />} />
                  <Route path="/tools/tosna30-calculator" element={<TOSNA30CalculatorPage />} />
                  <Route path="/tools/refractometer-correction-calculator" element={<RefractometerCorrectionCalculatorPage />} />
                  <Route path="/tools/og-calculator" element={<OGCalculatorPage />} />
                  <Route path="/tools/step-feed-calculator" element={<StepFeedCalculatorPage />} />
                  <Route path="/tools/fortification-calculator" element={<FortificationCalculatorPage />} />
                  <Route path="/insights" element={
                    <ProtectedRoute>
                      <InsightsPage />
                    </ProtectedRoute>
                  } />
                  <Route path="/tags" element={
                    <ProtectedRoute>
                      <MagicTags />
                    </ProtectedRoute>
                  } />
                  <Route path="/labels" element={
                    <ProtectedRoute>
                      <Labels />
                    </ProtectedRoute>
                  } />
                  <Route path="/affiliate-links" element={
                    <ProtectedRoute>
                      <AffiliateLinksPage />
                    </ProtectedRoute>
                  } />
                  <Route path="/account" element={
                    <ProtectedRoute>
                      <AccountPage />
                    </ProtectedRoute>
                  } />
                  <Route path="/hydrometers" element={
                    <ProtectedRoute>
                      <HydrometersPage />
                    </ProtectedRoute>
                  } />
                  <Route path="/feedback" element={<FeedbackPage />} />
                  <Route path="/community" element={
                    <ProtectedRoute>
                      <CommunityScreen />
                    </ProtectedRoute>
                  } />
                  <Route path="/community/:id" element={
                    <ProtectedRoute>
                      <PublicBatchDetails />
                    </ProtectedRoute>
                  } />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
              </SuspenseOutlet>
            </ErrorBoundary>
          </GoogleAnalyticsWrapper>
          </Router>
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
