import { Box, Container, Typography } from '@mui/material';
import { OverviewSection } from './components/OverviewSection';
import { FermentationTrendsSection } from './components/FermentationTrendsSection';
import { IngredientAnalysisSection } from './components/IngredientAnalysisSection';
import { TastingFeedbackSection } from './components/TastingFeedbackSection';
import { PhotoActivitySection } from './components/PhotoActivitySection';

export function InsightsPage() {
  return (
    <Container maxWidth="lg" sx={{ py: 2 }}>
      <Typography variant="h4" component="h1" mb={3}>
        Insights
      </Typography>
      <OverviewSection />
      <FermentationTrendsSection />
      <IngredientAnalysisSection />
      <Box
        sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: { md: 5 } }}
      >
        <TastingFeedbackSection />
        <PhotoActivitySection />
      </Box>
    </Container>
  );
}
