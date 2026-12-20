import { useState } from 'react';
import { useForm, FormProvider, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, TextField, Button, Typography, Alert } from '@mui/material';
import { useAuth } from '../../hooks/useAuth';
import { FirebaseError } from 'firebase/app';
import { useNavigate } from 'react-router-dom';
import { resetPasswordSchema, resetPasswordDefaults, type ResetPasswordData } from '../../schemas/auth';

interface Props {
  oobCode: string;
}

export function ResetPasswordForm({ oobCode }: Props) {
  const { confirmPasswordReset } = useAuth();
  const navigate = useNavigate();
  const [passwordReset, setPasswordReset] = useState(false);

  const methods = useForm<ResetPasswordData>({
    defaultValues: resetPasswordDefaults,
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onChange',
  });

  const onSubmit = async (data: ResetPasswordData) => {
    try {
      await confirmPasswordReset(oobCode, data.password);
      setPasswordReset(true);
    } catch (err) {
      if (err instanceof FirebaseError) {
        switch (err.code) {
          case 'auth/invalid-action-code':
            methods.setError('root', { message: 'Invalid or expired reset link' });
            break;
          case 'auth/weak-password':
            methods.setError('password', { message: 'Password is too weak' });
            break;
          default:
            methods.setError('root', { message: 'Failed to reset password' });
        }
      } else {
        methods.setError('root', { message: 'Failed to reset password' });
      }
    }
  };

  if (passwordReset) {
    return (
      <Box>
        <Alert severity="success" sx={{ mb: 2 }}>
          Password successfully reset! You can now sign in with your new password.
        </Alert>
        <Button
          fullWidth
          variant="contained"
          onClick={() => navigate('/auth')}
        >
          Sign in
        </Button>
      </Box>
    );
  }

  return (
    <FormProvider {...methods}>
      <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
        {methods.formState.errors.root && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {methods.formState.errors.root.message}
          </Alert>
        )}
        
        <Typography variant="body2" sx={{ mb: 2 }}>
          Enter your new password below.
        </Typography>

        <Controller
          name="password"
          control={methods.control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              fullWidth
              margin="normal"
              label="New Password"
              type="password"
              error={!!error}
              helperText={error?.message}
              disabled={methods.formState.isSubmitting}
            />
          )}
        />

        <Controller
          name="confirmPassword"
          control={methods.control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              fullWidth
              margin="normal"
              label="Confirm New Password"
              type="password"
              error={!!error}
              helperText={error?.message}
              disabled={methods.formState.isSubmitting}
            />
          )}
        />

        <Button
          type="submit"
          fullWidth
          variant="contained"
          sx={{ mt: 3 }}
          disabled={methods.formState.isSubmitting || !methods.formState.isValid}
        >
          {methods.formState.isSubmitting ? 'Resetting...' : 'Reset Password'}
        </Button>
      </Box>
    </FormProvider>
  );
} 