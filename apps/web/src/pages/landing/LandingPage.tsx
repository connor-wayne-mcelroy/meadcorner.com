import { independent } from '../../config/instance';
import { useEffect, type ReactNode } from 'react';
import { Box, Button, Container, Grid, Stack, Typography } from '@mui/material';
import { AiSetup } from '../../components/AiSetup';
import {
  ArrowForward,
  AutoGraph,
  CheckRounded,
  IosShare,
  LocalOffer,
  MenuBook,
  QrCode2,
  Science,
} from '@mui/icons-material';
import { Link as RouterLink, useLocation, useNavigationType } from 'react-router-dom';
import { CALCULATORS } from '../../constants/calculators';
import { trackEvent } from '../../hooks/useGoogleAnalytics';
import { usePageMeta } from '../../hooks/usePageMeta';
import { publicColors as c } from '../../theme/publicTheme';
import { AiAppsLink } from '../../components/AiAppsLink';
import { StoreLinks } from '../../components/public/StoreLinks';
import { BatchCardIllustration, HydrometerChartIllustration } from './illustrations';

export function LandingPage() {
  usePageMeta({
    title: 'Batch Journal: the batch log for meadmakers',
    description:
      'Track gravity, nutrients and tasting notes for every mead. Connect a RAPT Pill or Tilt hydrometer, plan TOSNA schedules and use free mead calculators.',
    path: '/',
  });
  useScrollToHash();

  return (
    <>
      <Hero />
      <Hydrometers />
      <Features />
      <Calculators />
      <Pricing />
      <ClosingCta />
    </>
  );
}

// React Router doesn't scroll to #fragments, and the header links here
// ("/#features") from other pages. Keyed on the location key too, so clicking
// the same section link again still jumps back to it. Back/Forward is left to
// the browser's scroll restoration; only a fresh load of a "/#section" URL
// (key "default") is a POP that should jump.
function useScrollToHash() {
  const { hash, key } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    if (!hash) return;
    if (navigationType === 'POP' && key !== 'default') return;
    const el = document.getElementById(hash.slice(1));
    el?.scrollIntoView({ block: 'start' });
  }, [hash, key]);
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <Typography
      sx={{
        color: c.amberDeep,
        fontWeight: 800,
        fontSize: '0.85rem',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        mb: 1.5,
      }}
    >
      {children}
    </Typography>
  );
}

function Section({
  id,
  children,
  tone = 'cream',
}: {
  id?: string;
  children: ReactNode;
  tone?: 'cream' | 'white';
}) {
  return (
    <Box
      component="section"
      id={id}
      sx={{
        py: { xs: 8, md: 12 },
        bgcolor: tone === 'white' ? c.white : c.cream,
        borderTop: tone === 'white' ? `1px solid ${c.line}` : undefined,
        borderBottom: tone === 'white' ? `1px solid ${c.line}` : undefined,
        // Leave room for the sticky header when jumping to an anchor.
        scrollMarginTop: '64px',
      }}
    >
      <Container maxWidth="lg">{children}</Container>
    </Box>
  );
}

function SectionHeading({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
}) {
  return (
    <Box sx={{ maxWidth: 680, mb: { xs: 5, md: 7 } }}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <Typography
        variant="h2"
        sx={{ fontSize: { xs: '2rem', md: '2.75rem' }, lineHeight: 1.15, mb: intro ? 2 : 0 }}
      >
        {title}
      </Typography>
      {intro && (
        <Typography sx={{ color: c.body, fontSize: '1.125rem', lineHeight: 1.65 }}>
          {intro}
        </Typography>
      )}
    </Box>
  );
}

function Hero() {
  return (
    <Box component="section" sx={{ pt: { xs: 6, md: 10 }, pb: { xs: 8, md: 12 } }}>
      <Container maxWidth="lg">
        <Grid container spacing={{ xs: 6, md: 8 }} alignItems="center">
          <Grid size={{ xs: 12, md: 6 }}>
            <Eyebrow>The batch log for meadmakers</Eyebrow>
            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: '2.75rem', sm: '3.5rem', md: '4.25rem' },
                lineHeight: 1.05,
                mb: 3,
              }}
            >
              Every batch, logged.
            </Typography>
            <Typography
              sx={{
                color: c.body,
                fontSize: { xs: '1.125rem', md: '1.25rem' },
                lineHeight: 1.6,
                mb: 4,
                maxWidth: 520,
              }}
            >
              Track gravity, nutrients and tasting notes for every mead you make. Connect a RAPT
              Pill or Tilt and the readings log themselves.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
              <Button
                component={RouterLink}
                to="/signup"
                variant="contained"
                size="large"
                endIcon={<ArrowForward />}
                onClick={() => trackEvent('cta_click', 'marketing', 'hero')}
              >
                Get started free
              </Button>
              <Button
                component={RouterLink}
                to="/tools"
                variant="outlined"
                size="large"
                color="inherit"
                sx={{ borderColor: c.line }}
                onClick={() => trackEvent('cta_click', 'marketing', 'hero_calculators')}
              >
                Try the calculators
              </Button>
            </Stack>
            <Box sx={{ mb: 3 }}>
              <AiSetup />
            </Box>
            <Typography sx={{ color: c.muted, fontSize: '0.9rem', mb: 1 }}>
              {independent ? 'Free on the web.' : 'Free on the web, iPhone and Android.'}
            </Typography>
            <StoreLinks location="hero" size="small" />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <BatchCardIllustration />
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

const HYDROMETER_STEPS = [
  {
    title: 'Copy your private URL',
    text: "Paste it into RAPT's data stream settings or the Tilt app's cloud URL.",
  },
  {
    title: 'Attach the hydrometer to a batch',
    text: "Readings start landing on that batch's chart. Move it to the next batch when this one is done.",
  },
  {
    title: 'Keep the readings that matter',
    text: 'Log any reading to the batch journal, next to your notes and nutrient additions.',
  },
];

function Hydrometers() {
  return (
    <Section id="hydrometers" tone="white">
      <Grid container spacing={{ xs: 6, md: 8 }} alignItems="center">
        <Grid size={{ xs: 12, md: 5 }}>
          <Eyebrow>Hydrometers</Eyebrow>
          <Typography
            variant="h2"
            sx={{ fontSize: { xs: '2rem', md: '2.75rem' }, lineHeight: 1.15, mb: 2 }}
          >
            Your hydrometer fills in the log.
          </Typography>
          <Typography sx={{ color: c.body, fontSize: '1.125rem', lineHeight: 1.65, mb: 4 }}>
            Batch Journal takes readings from a RAPT Pill or a Tilt. Gravity and temperature plot on
            the batch as they arrive, alongside the readings you take by hand, so you can see
            fermentation slow without opening the fermenter.
          </Typography>
          <Stack component="ol" spacing={2.5} sx={{ listStyle: 'none', p: 0, m: 0 }}>
            {HYDROMETER_STEPS.map((step, i) => (
              <Stack component="li" key={step.title} direction="row" spacing={2}>
                <Box
                  sx={{
                    flexShrink: 0,
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    bgcolor: c.amberWash,
                    color: c.amberDeep,
                    fontWeight: 800,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {i + 1}
                </Box>
                <Box>
                  <Typography sx={{ fontWeight: 700, color: c.ink }}>{step.title}</Typography>
                  <Typography sx={{ color: c.body }}>{step.text}</Typography>
                </Box>
              </Stack>
            ))}
          </Stack>
          <Typography sx={{ color: c.muted, fontSize: '0.9rem', mt: 3 }}>
            Hydrometer support is free. A Tilt sends its readings through the Tilt app on a phone
            near the fermenter, or through a TiltBridge or TiltPi.
          </Typography>
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <HydrometerChartIllustration />
        </Grid>
      </Grid>
    </Section>
  );
}

const FEATURES: { icon: ReactNode; title: string; text: string }[] = [
  {
    icon: <MenuBook />,
    title: 'A journal for every batch',
    text: 'Ingredients, gravity readings, photos and tasting notes on one timeline. Start from a recipe or from scratch.',
  },
  {
    icon: <Science />,
    title: 'Nutrient schedules',
    text: "Work out a TOSNA 3.0 schedule, then add it to the batch's recipe in one tap.",
  },
  {
    icon: <AutoGraph />,
    title: 'Insights across batches',
    text: 'Fermentation trends, the ingredients you reach for most, and how your meads rate in tastings.',
  },
  {
    icon: <IosShare />,
    title: 'Share and import recipes',
    text: 'Share a batch with a link. Other meadmakers can import the recipe with one tap.',
  },
  {
    icon: <LocalOffer />,
    title: 'Bottle labels',
    text: 'Upload your label artwork and print it on Avery 94100 sheets, mixing batches and quantities in one job.',
  },
  {
    icon: <QrCode2 />,
    title: 'Magic Tags',
    text: 'A QR tag on each bottle. Scan it to pull up the batch, add a gift message, and track who got which bottle.',
  },
];

function Features() {
  return (
    <Section id="features">
      <SectionHeading
        eyebrow="Features"
        title="Everything about a batch, in one place."
        intro="From the first gravity reading to the bottle you give away, Batch Journal keeps the whole story of each mead."
      />
      <Grid container spacing={3}>
        {FEATURES.map((feature) => (
          <Grid key={feature.title} size={{ xs: 12, sm: 6, md: 4 }}>
            <Box
              sx={{
                height: '100%',
                py: 2,
                borderTop: '1px solid ' + c.line,
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{ mb: 2 }}
              >
                <Box
                  aria-hidden
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: c.amberWash,
                    color: c.amberDeep,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {feature.icon}
                </Box>
              </Stack>
              <Typography
                component="h3"
                sx={{ fontWeight: 700, fontSize: '1.125rem', color: c.ink, mb: 1 }}
              >
                {feature.title}
              </Typography>
              <Typography sx={{ color: c.body, lineHeight: 1.6 }}>{feature.text}</Typography>
            </Box>
          </Grid>
        ))}
      </Grid>
      <AiAppsLink />
    </Section>
  );
}

function Calculators() {
  return (
    <Section id="calculators" tone="white">
      <SectionHeading
        eyebrow="Calculators"
        title="Free calculators. No account needed."
        intro="The numbers you need at every stage of a batch. Sign up when you want to save a schedule to a recipe."
      />
      <Grid container spacing={2}>
        {CALCULATORS.map((calc) => (
          <Grid key={calc.path} size={{ xs: 12, sm: 6, md: 4 }}>
            <Box
              component={RouterLink}
              to={calc.path}
              sx={{
                display: 'block',
                height: '100%',
                py: 2,
                borderBottom: '1px solid ' + c.line,
                textDecoration: 'none',
                color: 'inherit',
                transition: 'border-color 120ms ease, background-color 120ms ease',
                '&:hover': { borderColor: c.amber, bgcolor: c.cream },
                '&:focus-visible': { outline: `2px solid ${c.ink}`, outlineOffset: 2 },
              }}
            >
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography component="h3" sx={{ fontWeight: 700, color: c.ink }}>
                  {calc.name}
                </Typography>
                <ArrowForward aria-hidden sx={{ fontSize: 18, color: c.amberDeep }} />
              </Stack>
              <Typography sx={{ color: c.body, fontSize: '0.95rem', mt: 0.5 }}>
                {calc.summary}
              </Typography>
            </Box>
          </Grid>
        ))}
      </Grid>
    </Section>
  );
}

const FREE_ITEMS = [
  'Unlimited batch journals and recipes',
  'RAPT Pill and Tilt hydrometers',
  'Nutrient schedules and every calculator',
  'Insights across your batches',
  'Sharing, recipe import and the community feed',
  independent ? 'Web access on desktop and mobile' : 'Web, iPhone and Android',
  'Bottle labels, printed on Avery sheets',
  'Magic Tags for your bottles',
];

function CheckList({ items }: { items: string[] }) {
  return (
    <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', p: 0, m: 0 }}>
      {items.map((item) => (
        <Stack component="li" key={item} direction="row" spacing={1.25} alignItems="flex-start">
          <CheckRounded aria-hidden sx={{ color: c.amberDeep, fontSize: 20, mt: '2px' }} />
          <Typography sx={{ color: c.body }}>{item}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}

function Pricing() {
  return (
    <Section id="pricing">
      <SectionHeading
        eyebrow="Pricing"
        title="Free. Not a trial."
        intro="Every feature is included, from your first batch to the labels and Magic Tags on your bottles."
      />
      <CheckList items={FREE_ITEMS} />
      <Button
        component={RouterLink}
        to="/signup"
        variant="contained"
        size="large"
        sx={{ mt: 4 }}
        onClick={() => trackEvent('cta_click', 'marketing', 'pricing')}
      >
        Create your free account
      </Button>
    </Section>
  );
}

function ClosingCta() {
  return (
    <Box component="section" sx={{ py: { xs: 8, md: 12 }, bgcolor: c.ink, color: c.white }}>
      <Container maxWidth="md" sx={{ textAlign: 'center' }}>
        <Typography
          variant="h2"
          sx={{ color: c.white, fontSize: { xs: '2rem', md: '2.75rem' }, mb: 2 }}
        >
          Start your next batch here.
        </Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.78)', fontSize: '1.125rem', mb: 4 }}>
          {independent ? 'Free on the web.' : 'Free on the web, iPhone and Android. Your batches sync between all three.'}
        </Typography>
        <Button
          component={RouterLink}
          to="/signup"
          variant="contained"
          size="large"
          endIcon={<ArrowForward />}
          onClick={() => trackEvent('cta_click', 'marketing', 'closing')}
        >
          Get started free
        </Button>
      </Container>
    </Box>
  );
}
