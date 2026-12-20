import { useForm, FormProvider, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { Box, TextField, Button, Typography, Alert, Link } from '@mui/material';
import { useAuth } from '../../hooks/useAuth';
import { signUpSchema, signUpDefaults, type SignUpData } from '../../schemas/auth';
import { redirectQuery } from '../../utils/safeRedirect';

interface Props {
  onSwitch: () => void;
  /** Where to send the visitor once they've verified their email. */
  redirectTo?: string;
}

export function SignUpForm({ onSwitch, redirectTo }: Props) {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const methods = useForm<SignUpData>({
    defaultValues: signUpDefaults,
    resolver: zodResolver(signUpSchema),
    mode: 'onChange',
  });

  const onSubmit = async (data: SignUpData) => {
    try {
      await signUp(data.email, data.password);
      navigate(`/verify-email${redirectTo ? redirectQuery(redirectTo) : ''}`);
    } catch {
      methods.setError('root', { message: 'Failed to create an account' });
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

        <Controller
          name="confirmPassword"
          control={methods.control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              fullWidth
              margin="normal"
              label="Confirm Password"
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
          {methods.formState.isSubmitting ? 'Creating Account...' : 'Sign Up'}
        </Button>

        <Typography variant="body2" align="center" sx={{ mt: 2 }}>
          Already have an account? <Button variant="text" onClick={onSwitch}>Sign In</Button>
        </Typography>

        <Typography variant="caption" align="center" sx={{ mt: 1, display: 'block', color: 'text.secondary' }}>
          By signing up, you agree to our{' '}
          <Link href="https://www.termsfeed.com/live/0dfa48dd-24eb-4927-bf99-ed0ce4a24221" target="_blank" rel="noopener noreferrer" sx={{ color: 'inherit', textDecoration: 'underline' }}>Terms</Link>
          {' and '}
          <Link href="https://www.termsfeed.com/live/6c669154-ffa8-4093-8f9b-3b8fafa6ede5" target="_blank" rel="noopener noreferrer" sx={{ color: 'inherit', textDecoration: 'underline' }}>Privacy Policy</Link>.
        </Typography>
      </Box>
    </FormProvider>
  );
}
