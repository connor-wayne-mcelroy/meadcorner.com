import { Container, Typography, Box, Link } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { ChevronRight, Calculate, Science, Functions, Biotech } from '@mui/icons-material';
import { AiAppsLink } from '../../components/AiAppsLink';
import { CALCULATORS } from '../../constants/calculators';
import { usePageMeta } from '../../hooks/usePageMeta';

const PRESENTATION: Record<string, React.ReactNode> = {
  '/tools/abv-calculator': <Calculate />,
  '/tools/og-calculator': <Calculate />,
  '/tools/tosna30-calculator': <Science />,
  '/tools/backsweetening-calculator': <Calculate />,
  '/tools/step-feed-calculator': <Calculate />,
  '/tools/fortification-calculator': <Science />,
  '/tools/brix-calculator': <Functions />,
  '/tools/refractometer-correction-calculator': <Biotech />,
};

export function Tools() {
  usePageMeta({
    title: 'Free Mead Calculators | Batch Journal',
    description:
      'Free mead calculators: ABV, original gravity, TOSNA 3.0, backsweetening, step feeding, fortification, Brix and refractometer correction.',
    path: '/tools',
  });

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 2 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Mead Calculators
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          Free calculators for every stage of a batch, from the first gravity reading to bottling
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            columnGap: 5,
            mt: 3,
          }}
        >
          {CALCULATORS.map(({ path, name, summary }) => (
            <Link
              key={path}
              component={RouterLink}
              to={path}
              color="inherit"
              underline="none"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                py: 2.25,
                borderBottom: 1,
                borderColor: 'divider',
                '&:hover': { bgcolor: 'action.hover', color: 'primary.main' },
              }}
            >
              <Box sx={{ display: 'flex', color: 'primary.main' }}>
                {PRESENTATION[path] ?? <Calculate />}
              </Box>
              <Box flex={1}>
                <Typography variant="h6" component="h2" mb={0.5}>
                  {name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {summary}
                </Typography>
              </Box>
              <ChevronRight color="action" />
            </Link>
          ))}
        </Box>
        <AiAppsLink />
      </Box>
    </Container>
  );
}
