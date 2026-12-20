import { Box, Typography, Paper } from '@mui/material';
import { AutoAwesome as AutoAwesomeIcon } from '@mui/icons-material';

export function OnboardingSection() {
  return (
    <Paper
      square
      sx={{ py: 2, borderBlock: '1px solid', borderColor: 'divider', bgcolor: 'transparent' }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1 }}>
        <Box
          sx={{
            width: 32,
            height: 32,
            borderRadius: 1.25,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'primary.main',
          }}
        >
          <AutoAwesomeIcon sx={{ fontSize: 18, color: 'white' }} />
        </Box>
        <Typography variant="h6" fontWeight={600} sx={{ flex: 1, lineHeight: 1.3 }}>
          The Journal is Everything
        </Typography>
      </Box>

      <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6, mb: 0.5 }}>
        Every reading, photo, note, and observation goes into your batch journal. This becomes your
        complete brewing record and drives all the insights throughout the app.
      </Typography>

      <Typography variant="subtitle2" fontWeight={600} sx={{ mt: 2, mb: 1 }}>
        Recipe & Beyond
      </Typography>

      <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
        Fill out your recipe to plan ahead or let others import it to try. Then explore the rest of
        the app - tools, insights, and more - as you build your brewing knowledge.
      </Typography>
    </Paper>
  );
}
