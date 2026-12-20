import { useState } from 'react';
import { Box, Paper, Typography, Chip, Divider, Avatar, Button } from '@mui/material';
import { Person as PersonIcon } from '@mui/icons-material';
import { useAuth } from '../../hooks/useAuth';
import { ChangeEmailDialog } from './ChangeEmailDialog';

export function AccountInfo() {
  const { currentUser } = useAuth();
  const [changeEmailOpen, setChangeEmailOpen] = useState(false);

  if (!currentUser?.email) {
    return null;
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <Paper
      component="section"
      square
      sx={{ py: 3, bgcolor: 'transparent', borderBottom: 1, borderColor: 'divider' }}
    >
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Avatar
          sx={{
            bgcolor: 'grey.200',
            mr: 2,
            width: 40,
            height: 40,
          }}
        >
          <PersonIcon sx={{ color: 'grey.600' }} />
        </Avatar>
        <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
          Account Information
        </Typography>
      </Box>

      {/* Email Address */}
      <Box sx={{ mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.primary' }}>
              Email Address
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              Your primary contact
            </Typography>
          </Box>
          <Button size="small" variant="outlined" onClick={() => setChangeEmailOpen(true)}>
            Change
          </Button>
        </Box>
        <Typography
          variant="body1"
          sx={{
            color: 'primary.main',
            fontWeight: 500,
            wordBreak: 'break-all',
          }}
        >
          {currentUser.email}
        </Typography>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Email Verification */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.primary' }}>
            Email Verification
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            Account security status
          </Typography>
        </Box>
        <Chip
          label={currentUser.emailVerified ? 'Verified' : 'Unverified'}
          color={currentUser.emailVerified ? 'success' : 'default'}
          size="small"
          sx={{
            fontWeight: 600,
            minWidth: 80,
          }}
        />
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Member Since */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.primary' }}>
            Member Since
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            Account creation date
          </Typography>
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
          {currentUser.metadata?.creationTime
            ? formatDate(currentUser.metadata.creationTime)
            : 'Unknown'}
        </Typography>
      </Box>

      <ChangeEmailDialog
        open={changeEmailOpen}
        onClose={() => setChangeEmailOpen(false)}
        currentUser={currentUser}
      />
    </Paper>
  );
}
