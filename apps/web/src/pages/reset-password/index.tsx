import { usePageMeta } from '../../hooks/usePageMeta';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box, Container, Paper, Typography, Grid, Alert } from '@mui/material';
import { ResetPasswordForm } from '../auth/ResetPasswordForm';

export function ResetPasswordPage() {
  usePageMeta({ title: 'Reset password | Batch Journal', noindex: true });
  const [searchParams] = useSearchParams();
  const [oobCode, setOobCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const code = searchParams.get('oobCode');
    if (code) {
      setOobCode(code);
    } else {
      setError('Invalid or missing reset link. Please request a new password reset email.');
    }
  }, [searchParams]);

  return (
    <Box sx={{ minHeight: '100vh', minWidth: '100vw', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
      <Container maxWidth="sm">
        <Grid container spacing={6} alignItems="center" justifyContent="center">
          <Grid size={{ xs: 12 }}>
            <Paper elevation={3} sx={{ p: 4 }}>
              <Typography component="h1" variant="h5" sx={{ mb: 2 }}>
                Reset Password
              </Typography>
              
              {error ? (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {error}
                </Alert>
              ) : oobCode ? (
                <ResetPasswordForm oobCode={oobCode} />
              ) : (
                <Typography variant="body2">
                  Loading...
                </Typography>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
} 