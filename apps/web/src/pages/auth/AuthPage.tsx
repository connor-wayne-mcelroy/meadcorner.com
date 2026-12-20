import { independent } from '../../config/instance';
import { useMemo, useState } from 'react';
import { Box, Container, Link, ThemeProvider, Typography } from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { SignInForm } from './SignInForm';
import { SignUpForm } from './SignUpForm';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { safeRedirect } from '../../utils/safeRedirect';
import { usePageMeta } from '../../hooks/usePageMeta';
import { publicColors, publicTheme } from '../../theme/publicTheme';
import { StoreLinks } from '../../components/public/StoreLinks';

type Mode = 'signin' | 'signup' | 'forgot-password';

interface Props {
  defaultMode?: Mode;
}

const COPY: Record<Mode, { heading: string; sub: string }> = {
  signin: { heading: 'Welcome back', sub: 'Sign in to your batches.' },
  signup: {
    heading: 'Create your free account',
    sub: independent ? 'Track every batch on the web.' : 'Track every batch, on the web, iPhone and Android.',
  },
  'forgot-password': {
    heading: 'Reset your password',
    sub: "Enter your email and we'll send you a link.",
  },
};

export function AuthPage({ defaultMode = 'signin' }: Props) {
  const [mode, setMode] = useState<Mode>(defaultMode);
  const location = useLocation();
  const redirectTo = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const value = params.get('redirect');
    return value ? safeRedirect(value) : undefined;
  }, [location.search]);

  // Switching forms changes `mode` but not the URL, so indexing and the
  // canonical follow the route (/signup indexed, /signin not); only the tab
  // title follows the form on screen.
  const title = mode === 'signup' ? 'Create a free account | Batch Journal' : 'Sign in | Batch Journal';
  usePageMeta(
    defaultMode === 'signup'
      ? {
          title,
          description:
            'Create a free Batch Journal account to track every mead batch, connect a hydrometer and save nutrient schedules.',
          path: '/signup',
        }
      : { title, noindex: true }
  );

  const { heading, sub } = COPY[mode];

  return (
    <ThemeProvider theme={publicTheme}>
      <Box
        component="main"
        sx={{
          minHeight: '100vh',
          bgcolor: publicColors.cream,
          display: 'flex',
          flexDirection: 'column',
          py: { xs: 3, md: 5 },
        }}
      >
        <Container maxWidth="sm" sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <Link
            component={RouterLink}
            to="/"
            underline="hover"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
              color: publicColors.body,
              alignSelf: 'flex-start',
              mb: { xs: 3, md: 5 },
            }}
          >
            <ArrowBack fontSize="small" aria-hidden />
            Back to home
          </Link>

          <Box sx={{ textAlign: 'center', mb: 3 }}>
            {import.meta.env.VITE_OFFICIAL === '1' ? <Box component="img" src="/grayscale-horizontal-cropped.svg" alt="Mead Corner" sx={{ height: 26, display: 'block', mb: 2 }} /> : <Box component="span" sx={{ fontWeight: 800, fontSize: 19, color: 'text.primary', letterSpacing: -0.6, display: 'block', mb: 2 }}>Batch Journal</Box>}
            <Typography
              component="h1"
              variant="h3"
              sx={{ fontSize: { xs: '2rem', md: '2.4rem' }, mb: 1 }}
            >
              {heading}
            </Typography>
            <Typography sx={{ color: publicColors.body }}>{sub}</Typography>
          </Box>

          <Box sx={{ width: '100%', maxWidth: 430, mx: 'auto' }}>
            {mode === 'signin' ? (
              <SignInForm
                onSwitch={() => setMode('signup')}
                onForgotPassword={() => setMode('forgot-password')}
                redirectTo={redirectTo}
              />
            ) : mode === 'signup' ? (
              <SignUpForm onSwitch={() => setMode('signin')} redirectTo={redirectTo} />
            ) : (
              <ForgotPasswordForm onBack={() => setMode('signin')} />
            )}
          </Box>

          {!independent && (
            <Box sx={{ textAlign: 'center', mt: 4 }}>
              <Typography sx={{ color: publicColors.muted, fontSize: '0.9rem', mb: 1 }}>
                Also on iPhone and Android
              </Typography>
              <StoreLinks location={`auth_${mode}`} size="small" sx={{ justifyContent: 'center' }} />
            </Box>
          )}
        </Container>
      </Box>
    </ThemeProvider>
  );
}
