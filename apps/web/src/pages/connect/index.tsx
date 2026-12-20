import { useEffect, useRef, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Paper, Typography } from '@mui/material';
import { useAuth } from '../../hooks/useAuth';
import { ConnectError, completeAiAppConnection } from '../../api/connect';

/**
 * The sign-in step when an AI app (Claude, ChatGPT, ...) connects to the Batch Journal
 * connector. The app sends the user to AuthKit, AuthKit sends them here with an
 * `external_auth_id`, and once they're signed in with a verified email all that's left is
 * telling AuthKit who they are and following its redirect to the consent screen.
 * See docs/plans/mcp-server.md.
 *
 * The id is a live credential until it's spent, so it leaves the address bar at once: kept
 * in this tab's sessionStorage, it can't reach analytics (GA's own history tracking
 * included), the sign-in redirect or a referrer.
 */
export const CONNECT_ID_KEY = 'meadcorner.connect.externalAuthId';

// index.html moves the id here before analytics loads. sessionStorage can be blocked by
// browser policy, so the id is also kept on window for the rest of this page load.
type ConnectWindow = Window & { __meadcornerConnectId?: string };

function readStoredId(): string | null {
  try {
    const stored = sessionStorage.getItem(CONNECT_ID_KEY);
    if (stored) return stored;
  } catch {
    // storage blocked
  }
  return (window as ConnectWindow).__meadcornerConnectId ?? null;
}

function storeId(id: string | null) {
  (window as ConnectWindow).__meadcornerConnectId = id ?? undefined;
  try {
    if (id) sessionStorage.setItem(CONNECT_ID_KEY, id);
    else sessionStorage.removeItem(CONNECT_ID_KEY);
  } catch {
    // storage blocked: the window copy carries it
  }
}

export function ConnectPage() {
  const { currentUser, loading } = useAuth();
  const [params, setParams] = useSearchParams();
  const fromUrl = params.get('external_auth_id');
  const [externalAuthId] = useState(() => {
    if (fromUrl) storeId(fromUrl);
    return fromUrl ?? readStoredId();
  });
  const [error, setError] = useState<string | null>(null);
  const [retryable, setRetryable] = useState(false);
  // Bumped by "Try again": retries in place with the id this component holds, since a
  // reload would lose it where the browser blocks sessionStorage.
  const [attempt, setAttempt] = useState(0);
  // The user must say yes here before the id is spent. Anyone can start an AuthKit flow
  // and mail its /connect link to someone else; completing it silently would tie the
  // stranger's AI app to this account, with only AuthKit's consent screen in between.
  const [confirmed, setConfirmed] = useState(false);

  // A signed-out visit leaves for sign-in instead (with a clean redirect); stripping here
  // too would race that navigation back to /connect.
  const staying = !loading && currentUser !== null;
  useEffect(() => {
    if (fromUrl && staying) setParams({}, { replace: true });
  }, [fromUrl, staying, setParams]);
  // React's dev double-mount would otherwise spend the one-time id twice.
  const started = useRef<number | null>(null);

  const ready = !loading && currentUser?.emailVerified === true;

  useEffect(() => {
    if (!ready || !confirmed || !externalAuthId || started.current === attempt) return;
    started.current = attempt;
    // Spent either way: AuthKit accepts an id once.
    storeId(null);
    completeAiAppConnection(externalAuthId)
      .then(redirectUri => window.location.replace(redirectUri))
      .catch((err: unknown) => {
        // Not spent when the sign-in service was down: keep it for a retry.
        if (err instanceof ConnectError && err.retryable) {
          storeId(externalAuthId);
          setRetryable(true);
        }
        setError(err instanceof Error ? err.message : 'Connecting failed.');
      });
  }, [ready, confirmed, externalAuthId, attempt]);

  if (loading) {
    return (
      <Shell>
        <CircularProgress />
      </Shell>
    );
  }

  if (externalAuthId && !currentUser) {
    return <Navigate to={`/signin?redirect=${encodeURIComponent('/connect')}`} replace />;
  }

  if (!externalAuthId) {
    return (
      <Shell>
        <Typography variant="h5" gutterBottom>
          Nothing to connect
        </Typography>
        <Typography color="text.secondary">
          This page finishes connecting an AI app such as Claude or ChatGPT to your Batch Journal account. Start
          from the AI app: add the Batch Journal connector there, and it will bring you back here to sign in.
        </Typography>
        <Button variant="outlined" href="/mcp" sx={{ mt: 3 }}>
          See AI app setup instructions
        </Button>
      </Shell>
    );
  }

  if (!currentUser!.emailVerified) {
    return (
      <Shell>
        <Typography variant="h5" gutterBottom>
          Verify your email first
        </Typography>
        <Typography color="text.secondary">
          Connecting an AI app needs a verified email address. Verify yours, then start connecting again from
          your AI app.
        </Typography>
        <Button variant="contained" href="/verify-email" sx={{ mt: 3 }}>
          Verify email
        </Button>
      </Shell>
    );
  }

  if (error) {
    return (
      <Shell>
        <Typography variant="h5" gutterBottom>
          Couldn&apos;t connect your AI app
        </Typography>
        <Alert severity="error" sx={{ textAlign: 'left' }}>
          {error}
        </Alert>
        {retryable ? (
          <Button
            variant="contained"
            onClick={() => {
              setError(null);
              setRetryable(false);
              setAttempt(n => n + 1);
            }}
            sx={{ mt: 3 }}
          >
            Try again
          </Button>
        ) : (
          <Button variant="outlined" href="/" sx={{ mt: 3 }}>
            Back to Batch Journal
          </Button>
        )}
      </Shell>
    );
  }

  if (!confirmed) {
    return (
      <Shell>
        <Typography variant="h5" gutterBottom>
          Connect an AI app to your account?
        </Typography>
        <Typography color="text.secondary" gutterBottom>
          An AI app such as Claude or ChatGPT is asking to read and update the batches in your Batch Journal
          account{currentUser!.email ? ` (${currentUser!.email})` : ''}.
        </Typography>
        <Typography color="text.secondary">
          Only continue if you started connecting from your own AI app just now. If you followed a link someone
          sent you, cancel.
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 3 }}>
          <Button
            variant="outlined"
            onClick={() => {
              storeId(null);
              window.location.replace('/');
            }}
          >
            Cancel
          </Button>
          <Button variant="contained" onClick={() => setConfirmed(true)}>
            Continue
          </Button>
        </Box>
      </Shell>
    );
  }

  return (
    <Shell>
      <CircularProgress />
      <Typography variant="h5" sx={{ mt: 2 }} gutterBottom>
        Connecting your AI app…
      </Typography>
      <Typography color="text.secondary">
        Next you&apos;ll be asked to allow it to read and update your batches.
      </Typography>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ maxWidth: 480, mx: 'auto', my: 8, px: 2 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 3, textAlign: 'center' }}>
        {children}
      </Paper>
    </Box>
  );
}
