import { useState } from 'react';
import { Box, Paper, Typography, Button } from '@mui/material';
import { useAuth } from '../../hooks/useAuth';
import { sendEmailVerification } from 'firebase/auth';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { safeRedirect } from '../../utils/safeRedirect';
import { usePageMeta } from '../../hooks/usePageMeta';

const VerifyEmailPage = () => {
  const { currentUser, logout } = useAuth();
  const [sent, setSent] = useState(false);
  const [checking, setChecking] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  usePageMeta({ title: 'Verify your email | Batch Journal', noindex: true });

  if (!currentUser) {
    return null;
  }

  async function handleResend() {
    await sendEmailVerification(currentUser!);
    setSent(true);
  }

  async function handleCheck() {
    setChecking(true);
    await currentUser!.reload();
    await currentUser!.getIdToken(true);
    if (currentUser!.emailVerified) {
      navigate(safeRedirect(searchParams.get('redirect')));
    }
    setChecking(false);
  }

  async function handleLogout() {
    await logout();
    navigate('/signin');
  }

  return (
    <Box sx={{ maxWidth: 500, mx: 'auto', my: 6 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
        <Typography variant="h4" gutterBottom>
          Verify Your Email
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          We have sent a verification link to {currentUser.email}. Please check your inbox and verify your email address.
        </Typography>
        <Button variant="contained" onClick={handleCheck} sx={{ mr: 2 }} disabled={checking}>
          {checking ? 'Checking...' : 'I have verified'}
        </Button>
        <Button variant="outlined" onClick={handleResend} sx={{ mr: 2 }}>
          {sent ? 'Email Sent' : 'Resend Email'}
        </Button>
        <Button variant="text" onClick={handleLogout} sx={{ display: 'block', mt: 2 }}>
          Sign Out
        </Button>
      </Paper>
    </Box>
  );
};

export default VerifyEmailPage;
