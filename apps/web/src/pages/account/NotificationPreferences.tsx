import {
  Paper,
  Typography,
  Box,
  Switch,
  FormControlLabel,
  Alert,
  CircularProgress,
} from '@mui/material';
import { NotificationsActive } from '@mui/icons-material';
import { useMe } from '../../hooks/useMe';
import { useUpdateMe } from './useUpdateMe';

export function NotificationPreferences() {
  const { data: user, isPending: userPending, error: userError } = useMe();
  const { mutate: updateMe, isPending: updateMePending, isError: updateMeError } = useUpdateMe();

  const handleLikesToggle = (event: React.ChangeEvent<HTMLInputElement>) => {
    updateMe({ emailLikesEnabled: event.target.checked });
  };

  const handleCommentsToggle = (event: React.ChangeEvent<HTMLInputElement>) => {
    updateMe({ emailCommentsEnabled: event.target.checked });
  };

  if (userPending) {
    return (
      <Paper
        component="section"
        square
        sx={{ py: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', py: 2 }}>
          <CircularProgress size={24} sx={{ mr: 2 }} />
          <Typography>Loading preferences...</Typography>
        </Box>
      </Paper>
    );
  }

  if (userError || !user) {
    return (
      <Paper
        component="section"
        square
        sx={{ py: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}
      >
        <Alert severity="error">Failed to load notification preferences.</Alert>
      </Paper>
    );
  }

  const likesEnabled = user.emailLikesEnabled ?? true;
  const commentsEnabled = user.emailCommentsEnabled ?? true;

  return (
    <Paper
      component="section"
      square
      sx={{ py: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <NotificationsActive sx={{ mr: 2, fontSize: 28, color: 'primary.main' }} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Notifications
        </Typography>
      </Box>

      <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
        Choose which emails you want to receive from Batch Journal.
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column' }}>
        <FormControlLabel
          control={
            <Switch
              checked={likesEnabled}
              onChange={handleLikesToggle}
              disabled={updateMePending}
            />
          }
          label="Email me when someone likes one of my recipes"
        />
        <FormControlLabel
          control={
            <Switch
              checked={commentsEnabled}
              onChange={handleCommentsToggle}
              disabled={updateMePending}
            />
          }
          label="Email me when someone comments on one of my recipes"
        />
      </Box>

      {updateMeError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          Failed to update notification preference. Please try again.
        </Alert>
      )}
    </Paper>
  );
}
