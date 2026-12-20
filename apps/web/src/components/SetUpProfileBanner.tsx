import { useEffect, useState } from 'react';
import { Alert, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useMe } from '../hooks/useMe';

const DISMISS_KEY_PREFIX = 'mc.profileBannerDismissedAt:';
const DISMISS_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

function keyFor(userId: string): string {
  return DISMISS_KEY_PREFIX + userId;
}

function readDismissed(userId: string): boolean {
  if (typeof window === 'undefined') return false;
  const raw = window.localStorage.getItem(keyFor(userId));
  if (!raw) return false;
  const ts = Number(raw);
  if (!Number.isFinite(ts)) return false;
  return Date.now() - ts < DISMISS_WINDOW_MS;
}

export function SetUpProfileBanner() {
  const { data: user } = useMe();
  const userId = user ? (user as { id: string }).id : null;
  const isProfilePublic = user
    ? !!(user as { isProfilePublic?: boolean }).isProfilePublic
    : false;
  const [dismissed, setDismissed] = useState<boolean>(false);

  useEffect(() => {
    if (!userId) {
      setDismissed(false);
      return;
    }
    setDismissed(readDismissed(userId));
  }, [userId]);

  useEffect(() => {
    if (userId && isProfilePublic) {
      // Clear the dismissal so the banner returns if they later turn the
      // profile private again.
      window.localStorage.removeItem(keyFor(userId));
    }
  }, [userId, isProfilePublic]);

  if (!user || !userId) return null;
  if (isProfilePublic) return null;
  if (dismissed) return null;

  const handleDismiss = () => {
    window.localStorage.setItem(keyFor(userId), String(Date.now()));
    setDismissed(true);
  };

  return (
    <Alert
      severity="info"
      onClose={handleDismiss}
      action={
        <Button
          component={RouterLink}
          to="/account"
          size="small"
          color="inherit"
          sx={{ fontWeight: 600 }}
        >
          Set up
        </Button>
      }
      sx={{ mb: 2, borderRadius: 2 }}
    >
      Get credit for your brews — set up your public profile so other brewers can see your name on shared batches.
    </Alert>
  );
}

export default SetUpProfileBanner;
