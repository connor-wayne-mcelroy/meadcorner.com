import { Box, Typography } from '@mui/material';
import { SetupCard } from './SetupCard';
import { HydrometerList } from './HydrometerList';

export function HydrometersPage() {
  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', my: 6, px: 2 }}>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
        Hydrometers
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Connect a digital hydrometer and Batch Journal records its gravity and temperature for you.
      </Typography>

      <SetupCard />
      <HydrometerList />
    </Box>
  );
}
