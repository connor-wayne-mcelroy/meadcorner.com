import { useForm, FormProvider, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, TextField, Button, Typography, Alert } from '@mui/material';
import { useAuth } from '../../hooks/useAuth';
import { FirebaseError } from 'firebase/app';
import { useNavigate } from 'react-router-dom';
import { signInSchema, signInDefaults, type SignInData } from '../../schemas/auth';

interface Props {
  onSwitch: () => void;
  onForgotPassword: () => void;
  redirectTo?: string;
}

export function SignInForm({ onSwitch, onForgotPassword, redirectTo }: Props) {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const methods = useForm<SignInData>({
    defaultValues: signInDefaults,
    resolver: zodResolver(signInSchema),
    mode: 'onChange',
  });

  const onSubmit = async (data: SignInData) => {
    try {
      await signIn(data.email, data.password);
      navigate(redirectTo || '/');
    } catch (err) {
      if (err instanceof FirebaseError) {
        switch (err.code) {
          case 'auth/invalid-email':
            methods.setError('email', { message: 'Invalid email address' });
            break;
          case 'auth/user-disabled':
            methods.setError('root', { message: 'This account has been disabled' });
            break;
          case 'auth/user-not-found':
            methods.setError('email', { message: 'No account found with this email' });
            break;
          case 'auth/wrong-password':
            methods.setError('password', { message: 'Incorrect password' });
            break;
          default:
            methods.setError('root', { message: 'Failed to sign in' });
        }
      } else {
        methods.setError('root', { message: 'Failed to sign in' });
      }
    }
  };

  return (
    <FormProvider {...methods}>
      <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
        {methods.formState.errors.root && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {methods.formState.errors.root.message}
          </Alert>
        )}
        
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

        <Controller
          name="password"
          control={methods.control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              fullWidth
              margin="normal"
              label="Password"
              type="password"
              error={!!error}
              helperText={error?.message}
              disabled={methods.formState.isSubmitting}
            />
          )}
        />

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
          <Button
            variant="text"
            size="small"
            onClick={onForgotPassword}
            disabled={methods.formState.isSubmitting}
          >
            Forgot Password?
          </Button>
        </Box>

        <Button
          type="submit"
          fullWidth
          variant="contained"
          sx={{ mt: 3 }}
          disabled={methods.formState.isSubmitting || !methods.formState.isValid}
        >
          {methods.formState.isSubmitting ? 'Signing in...' : 'Sign In'}
        </Button>

        <Typography variant="body2" align="center" sx={{ mt: 2 }}>
          Don&apos;t have an account? <Button variant="text" onClick={onSwitch}>Sign Up</Button>
        </Typography>
      </Box>
    </FormProvider>
  );
}
