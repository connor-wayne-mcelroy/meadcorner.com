import { independent } from '../../config/instance';
import {
  Box,
  Button,
  Container,
  Grid,
  Link,
  Stack,
  ThemeProvider,
  Typography,
} from '@mui/material';
import { Link as RouterLink, Outlet, useLocation } from 'react-router-dom';
import { SuspenseOutlet } from '../SuspenseOutlet';
import { CALCULATORS } from '../../constants/calculators';
import { useAuth } from '../../hooks/useAuth';
import { trackEvent } from '../../hooks/useGoogleAnalytics';
import { redirectQuery } from '../../utils/safeRedirect';
import { publicColors, publicTheme } from '../../theme/publicTheme';
import { StoreLinks } from './StoreLinks';
import { X_COMMUNITY_URL } from './externalLinks';

// Header and footer for visitors without a verified account: the landing page
// and the calculators. Signed-in, verified users get the app's Layout instead.
export function PublicLayout() {
  return (
    <ThemeProvider theme={publicTheme}>
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: publicColors.cream,
        }}
      >
        <SkipLink />
        <PublicHeader />
        <Box component="main" id="main" tabIndex={-1} sx={{ flex: 1, outline: 'none' }}>
          <SuspenseOutlet>
            <Outlet />
          </SuspenseOutlet>
        </Box>
        <PublicFooter />
      </Box>
    </ThemeProvider>
  );
}

function SkipLink() {
  return (
    <Link
      href="#main"
      sx={{
        position: 'absolute',
        left: 16,
        top: -60,
        zIndex: 2000,
        px: 2,
        py: 1,
        bgcolor: publicColors.ink,
        color: publicColors.white,
        borderRadius: 1,
        '&:focus': { top: 12 },
      }}
    >
      Skip to content
    </Link>
  );
}

function PublicHeader() {
  const { currentUser } = useAuth();
  // Sign in / sign up from a calculator comes back to that calculator.
  const { pathname } = useLocation();
  const returnTo = redirectQuery(pathname);

  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 1100,
        bgcolor: 'rgba(250,251,252,0.96)',
        backdropFilter: 'saturate(140%) blur(8px)',
        borderBottom: `1px solid ${publicColors.line}`,
      }}
    >
      <Container
        maxWidth="lg"
        sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 }, height: 64 }}
      >
        <Box
          component={RouterLink}
          to="/"
          aria-label="Batch Journal home"
          sx={{ display: 'flex', alignItems: 'center' }}
        >
          {import.meta.env.VITE_OFFICIAL === '1' ? <Box component="img" src="/grayscale-horizontal-cropped.svg" alt="Mead Corner" sx={{ height: 26, display: 'block', mb: 0 }} /> : <Box component="span" sx={{ fontWeight: 800, fontSize: 19, color: 'text.primary', letterSpacing: -0.6, display: 'block' }}>Batch Journal</Box>}
        </Box>
        {/* "/" is the app, not the landing page, once someone is signed in
            (unverified users are sent to /verify-email), so its section links
            only show to signed-out visitors.
            The full row only fits from md;
            between sm and md show Calculators alone and the short CTA. */}
        <Box
          component="nav"
          aria-label="Main"
          sx={{ display: { xs: 'none', sm: 'flex' }, gap: 0.5, ml: { sm: 1, md: 2 } }}
        >
          {!currentUser && (
            <Button
              component={RouterLink}
              to="/#features"
              color="inherit"
              sx={{ display: { xs: 'none', md: 'inline-flex' } }}
            >
              Features
            </Button>
          )}
          <Button component={RouterLink} to="/tools" color="inherit">
            Calculators
          </Button>
          {!independent && <Button component={RouterLink} to="/mcp" color="inherit" sx={{ display: { xs: 'none', md: 'inline-flex' } }}>
            AI apps
          </Button>}
          {!currentUser && (
            <Button
              component={RouterLink}
              to="/#pricing"
              color="inherit"
              sx={{ display: { xs: 'none', md: 'inline-flex' } }}
            >
              Pricing
            </Button>
          )}
        </Box>
        <Box sx={{ flex: 1 }} />
        {currentUser ? (
          <Button component={RouterLink} to="/" variant="contained">
            Open the app
          </Button>
        ) : (
          <Stack direction="row" spacing={{ xs: 0.5, sm: 1 }} sx={{ flexShrink: 0 }}>
            <Button component={RouterLink} to={`/signin${returnTo}`} color="inherit">
              Sign in
            </Button>
            <Button
              component={RouterLink}
              to={`/signup${returnTo}`}
              variant="contained"
              onClick={() => trackEvent('cta_click', 'marketing', 'header')}
              sx={{ whiteSpace: 'nowrap' }}
            >
              {/* display:none text is left out of the accessible name too. */}
              <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
                Get started free
              </Box>
              <Box component="span" sx={{ display: { xs: 'inline', md: 'none' } }}>
                Sign up
              </Box>
            </Button>
          </Stack>
        )}
      </Container>
    </Box>
  );
}

function FooterHeading({ children }: { children: React.ReactNode }) {
  return (
    <Typography
      component="h2"
      sx={{
        fontSize: '0.8rem',
        fontWeight: 800,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: publicColors.muted,
        mb: 1.5,
      }}
    >
      {children}
    </Typography>
  );
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      component={RouterLink}
      to={to}
      underline="hover"
      sx={{ color: publicColors.body, fontWeight: 500, display: 'block', py: 0.5 }}
    >
      {children}
    </Link>
  );
}

function PublicFooter() {
  const { currentUser } = useAuth();

  return (
    <Box
      component="footer"
      sx={{
        borderTop: `1px solid ${publicColors.line}`,
        bgcolor: publicColors.white,
        py: { xs: 6, md: 8 },
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 4 }}>
            {import.meta.env.VITE_OFFICIAL === '1' ? <Box component="img" src="/grayscale-horizontal-cropped.svg" alt="Mead Corner" sx={{ height: 26, display: 'block', mb: 2 }} /> : <Box component="span" sx={{ fontWeight: 800, fontSize: 19, color: 'text.primary', letterSpacing: -0.6, display: 'block', mb: 2 }}>Batch Journal</Box>}
            <Typography variant="body2" sx={{ color: publicColors.body, maxWidth: 320, mb: 2 }}>
              The batch log for meadmakers.{!independent && ' Free on the web, iPhone and Android.'}
            </Typography>
            <StoreLinks location="footer" size="small" />
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <FooterHeading>Product</FooterHeading>
            {!independent && <FooterLink to="/mcp">AI apps (MCP)</FooterLink>}
            {currentUser ? (
              <FooterLink to="/">Open the app</FooterLink>
            ) : (
              <>
                <FooterLink to="/#features">Features</FooterLink>
                <FooterLink to="/#hydrometers">Hydrometers</FooterLink>
                <FooterLink to="/#pricing">Pricing</FooterLink>
                <FooterLink to="/signup">Create an account</FooterLink>
                <FooterLink to="/signin">Sign in</FooterLink>
              </>
            )}
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <FooterHeading>Calculators</FooterHeading>
            {CALCULATORS.slice(0, 6).map((c) => (
              <FooterLink key={c.path} to={c.path}>
                {c.name}
              </FooterLink>
            ))}
            <FooterLink to="/tools">All calculators</FooterLink>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <FooterHeading>Community</FooterHeading>
            {!independent && <FooterLink to="/support">Support Mead Corner</FooterLink>}
            <Link
              href={X_COMMUNITY_URL}
              target="_blank"
              rel="noopener"
              underline="hover"
              sx={{ color: publicColors.body, fontWeight: 500, display: 'block', py: 0.5 }}
            >
              Mead community on X
            </Link>
          </Grid>
        </Grid>
        <Typography variant="body2" sx={{ color: publicColors.muted, mt: 6 }}>
          Based on Mead Corner
          {import.meta.env.PROD && (
            <Link href="/third-party-notices.txt" color="inherit" sx={{ ml: 2 }}>Third-party notices</Link>
          )}
        </Typography>
      </Container>
    </Box>
  );
}
