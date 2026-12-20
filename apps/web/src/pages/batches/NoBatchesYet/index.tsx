import { Box } from '@mui/material';
import { HeroSection } from './HeroSection';
import { OnboardingSection } from './OnboardingSection';
import { GettingStartedSection } from './GettingStartedSection';

export function NoBatchesYet() {
  return (
    <Box sx={{ p: 2, maxWidth: 500, mx: 'auto' }}>
      <HeroSection />
      <OnboardingSection />
      <GettingStartedSection />
    </Box>
  );
}
