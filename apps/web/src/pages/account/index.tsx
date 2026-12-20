import { independent, supportEmail } from '../../config/instance';
import {
  APPLE_SUBSCRIPTIONS_URL,
  PLAY_SUBSCRIPTIONS_URL,
} from '@meadcorner/brewing/support';
import { useState } from 'react';
import { Button, Alert, Typography, Box, Link } from '@mui/material';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { api } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { VolumeUnitPreference } from './VolumeUnitPreference';
import { AccountInfo } from './AccountInfo';
import { NotificationPreferences } from './NotificationPreferences';
import { ProfileSettings } from './ProfileSettings';
import { DataExport } from './DataExport';

const AccountPage = () => {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [deleteError, setDeleteError] = useState(false);
  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(false);
    try {
      await api.delete('/users/me');
      await logout();
      navigate('/signin');
    } catch {
      setDeleteError(true);
    } finally {
      setDeleting(false);
      setOpen(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', my: 2, px: 2 }}>
      <Typography component="h1" variant="h4">
        Settings
      </Typography>
      <AccountInfo />

      {/* Public Profile Section */}
      <ProfileSettings />

      {/* Volume Unit Preference Section */}
      <VolumeUnitPreference />

      {/* Notification Preferences Section */}
      <NotificationPreferences />

      <DataExport />

      <Box component="section" sx={{ py: 3, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="h5" mb={1}>
          Support
        </Typography>
        <Link href={'mailto:' + supportEmail}>{supportEmail}</Link>
        {!independent && (
          <Box component="details" sx={{ mt: 1 }}>
            <Box component="summary" sx={{ cursor: 'pointer' }}>Past purchases</Box>
            <Typography variant="body2" sx={{ mt: 1 }}>
              If you subscribed before Mead Corner became free, you can review your old subscription in the{' '}
              <Link href={APPLE_SUBSCRIPTIONS_URL}>App Store</Link> or{' '}
              <Link href={PLAY_SUBSCRIPTIONS_URL}>Google Play</Link>, or email us for help.
            </Typography>
          </Box>
        )}
      </Box>
      {!independent && (
        <Box component="section" sx={{ py: 3, borderBottom: 1, borderColor: 'divider' }}>
          <Link href="/support">Support Mead Corner</Link>
          <Typography variant="body2" color="text.secondary" mt={1}>
            Help with hosting costs, suggest a tool or contribute code.
          </Typography>
        </Box>
      )}
      <Box component="section" py={3}>
        {deleteError && (
          <Alert severity="error">
            Couldn’t complete account deletion. Check your account or contact support.
          </Alert>
        )}
        <Typography variant="h5" gutterBottom color="error.main">
          Delete account
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Manage your account settings. Deleting your account will permanently remove all your data
          and cannot be undone.
        </Typography>
        <Button
          variant="contained"
          color="error"
          onClick={() => setOpen(true)}
          sx={{ mt: 2, fontWeight: 600, letterSpacing: 1, px: 3, py: 1.5 }}
        >
          Delete Account
        </Button>
        <ConfirmDialog
          open={open}
          onClose={() => setOpen(false)}
          onConfirm={handleDelete}
          title="Delete Account"
          description="Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently deleted."
          isSubmitting={deleting}
          confirmText="Delete"
          cancelText="Cancel"
        />
      </Box>
    </Box>
  );
};

export default AccountPage;
