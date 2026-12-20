import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField
} from '@mui/material';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  verifyBeforeUpdateEmail
} from 'firebase/auth';
import type { User } from 'firebase/auth';

interface ChangeEmailDialogProps {
  open: boolean;
  onClose: () => void;
  currentUser: User;
}

function errorMessage(code: string | undefined): string {
  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect password. Please try again.';
    case 'auth/invalid-email':
      return 'That email address is not valid.';
    case 'auth/email-already-in-use':
      return 'That email address is already in use by another account.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

export function ChangeEmailDialog({ open, onClose, currentUser }: ChangeEmailDialogProps) {
  const [newEmail, setNewEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const handleClose = () => {
    setNewEmail('');
    setPassword('');
    setError(null);
    setSentTo(null);
    setSubmitting(false);
    onClose();
  };

  const handleSubmit = async () => {
    const trimmed = newEmail.trim();
    if (!trimmed || !currentUser.email) return;
    if (trimmed.toLowerCase() === currentUser.email.toLowerCase()) {
      setError('That is already your current email address.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const credential = EmailAuthProvider.credential(currentUser.email, password);
      await reauthenticateWithCredential(currentUser, credential);
      await verifyBeforeUpdateEmail(currentUser, trimmed);
      setSentTo(trimmed);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      setError(errorMessage(code));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <DialogTitle>Change Email Address</DialogTitle>
      {sentTo ? (
        <>
          <DialogContent>
            <Alert severity="success" sx={{ mb: 2 }}>
              Verification link sent to <strong>{sentTo}</strong>
            </Alert>
            <DialogContentText>
              Open the link in that email to confirm the change. Once confirmed, you&apos;ll be
              signed out everywhere — sign back in with your new email address and your existing
              password.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose} variant="contained">
              Done
            </Button>
          </DialogActions>
        </>
      ) : (
        <>
          <DialogContent>
            <DialogContentText sx={{ mb: 2 }}>
              We&apos;ll send a verification link to your new address. Your email only changes
              after you click that link.
            </DialogContentText>
            <TextField
              autoFocus
              fullWidth
              label="New email address"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              disabled={submitting}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Current password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              helperText="Required to confirm it's you"
            />
            {error && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {error}
              </Alert>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              variant="contained"
              disabled={submitting || !newEmail.trim() || !password}
            >
              {submitting ? 'Sending…' : 'Send verification link'}
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
