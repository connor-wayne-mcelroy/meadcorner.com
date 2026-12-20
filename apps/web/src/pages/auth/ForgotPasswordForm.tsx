import { useState } from 'react';
import { useForm, FormProvider, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, TextField, Button, Typography, Alert } from '@mui/material';
import { useAuth } from '../../hooks/useAuth';
import { FirebaseError } from 'firebase/app';
import {
  forgotPasswordSchema,
  forgotPasswordDefaults,
  type ForgotPasswordData,
} from '../../schemas/auth';

interface Props {
  onBack: () => void;
}

export function ForgotPasswordForm({ onBack }: Props) {
  const { sendPasswordResetEmail } = useAuth();
  const [emailSent, setEmailSent] = useState(false);

  const methods = useForm<ForgotPasswordData>({
    defaultValues: forgotPasswordDefaults,
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onChange',
  });

  const onSubmit = async (data: ForgotPasswordData) => {
    try {
      await sendPasswordResetEmail(data.email);
      setEmailSent(true);
    } catch (err) {
      if (err instanceof FirebaseError) {
        switch (err.code) {
          case 'auth/invalid-email':
            methods.setError('email', { message: 'Invalid email address' });
            break;
          case 'auth/user-not-found':
            methods.setError('email', { message: 'No account found with this email' });
            break;
          default:
            methods.setError('root', { message: 'Failed to send reset email' });
        }
      } else {
        methods.setError('root', { message: 'Failed to send reset email' });
      }
    }
  };

  if (emailSent) {
    return (
      <Box>
        <Alert severity="success" sx={{ mb: 2 }}>
          Password reset email sent! Check your inbox and follow the link to reset your password.
        </Alert>
        <Typography variant="body2" sx={{ mb: 2 }}>
          Didn&apos;t receive the email? Check your spam folder or try again.
        </Typography>
        <Button
          fullWidth
          variant="outlined"
          onClick={() => {
            setEmailSent(false);
            methods.reset();
          }}
        >
          Send Another Email
        </Button>
        <Typography variant="body2" align="center" sx={{ mt: 2 }}>
          <Button variant="text" onClick={onBack}>
            Back to Sign In
          </Button>
        </Typography>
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
          Enter your email address and we&apos;ll send you a link to reset your password.
        </Typography>

        <Controller
          name="email"
          control={methods.control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              fullWidth
              margin="normal"
              label="Email"
              type="email"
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
          {methods.formState.isSubmitting ? 'Sending...' : 'Send Reset Email'}
        </Button>

        <Typography variant="body2" align="center" sx={{ mt: 2 }}>
          <Button variant="text" onClick={onBack}>
            Back to Sign In
          </Button>
        </Typography>
      </Box>
    </FormProvider>
  );
}
