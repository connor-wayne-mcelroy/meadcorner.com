import { useState } from 'react';
import { Box, Typography, Paper, Button } from '@mui/material';
import {
  LocalFlorist as LocalFloristIcon,
  AutoAwesome as AutoAwesomeIcon,
} from '@mui/icons-material';
import { BatchDialogs } from '../BatchDialogs';

export function HeroSection() {
  const [wizardOpen, setWizardOpen] = useState(false);

  return (
    <>
      <BatchDialogs active={wizardOpen ? 'wizard' : null} onClose={() => setWizardOpen(false)} />

      <Box sx={{ textAlign: 'center', mb: 3, pt: 2 }}>
        <Typography variant="h4" fontWeight={700} sx={{ mb: 1.5, lineHeight: 1.2 }}>
          Welcome to Batch Journal
        </Typography>

        <Typography
          variant="body1"
          color="text.secondary"
          sx={{ mb: 3, maxWidth: 320, mx: 'auto', lineHeight: 1.5 }}
        >
          Your complete mead-making companion for tracking, learning, and sharing
        </Typography>

        <Paper square sx={{ py: 2, bgcolor: 'transparent', maxWidth: 400, mx: 'auto' }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
              mb: 1.5,
            }}
          >
            <LocalFloristIcon sx={{ fontSize: 20, color: 'primary.main' }} />
            <Typography variant="subtitle1" fontWeight={600}>
              Start Your Journey
            </Typography>
          </Box>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ textAlign: 'center', lineHeight: 1.6 }}
          >
            Create your first batch to get started. Track your process, learn from your data, and
            share your recipes with the community.
          </Typography>

          <Button
            variant="contained"
            fullWidth
            onClick={() => setWizardOpen(true)}
            startIcon={<AutoAwesomeIcon />}
            sx={{ mt: 2, py: 1.25, fontWeight: 600 }}
          >
            Start a beginner batch
          </Button>
        </Paper>
      </Box>
    </>
  );
}
