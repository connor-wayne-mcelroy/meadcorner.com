import { Box, Typography, Paper } from '@mui/material';
import {
  Share as ShareIcon,
  PhotoCamera as PhotoCameraIcon,
  Lightbulb as LightbulbIcon,
} from '@mui/icons-material';

const benefits = [
  {
    icon: ShareIcon,
    title: 'Share & Connect',
    description: 'Share your complete brewing journey. Let others import your recipe with one tap.',
  },
  {
    icon: PhotoCameraIcon,
    title: 'Document Everything',
    description:
      'Add photos, notes, and observations to create a complete brewing diary you can reference later.',
  },
  {
    icon: LightbulbIcon,
    title: 'Learn & Improve',
    description:
      'Discover patterns in your brewing process and get insights that help you make better mead.',
  },
];

export function GettingStartedSection() {
  return (
    <Paper square sx={{ py: 2, bgcolor: 'transparent' }}>
      <Typography variant="h5" fontWeight={600} sx={{ textAlign: 'center', mb: 3 }}>
        Why Batch Journal?
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        {benefits.map((benefit, index) => {
          const IconComponent = benefit.icon;
          return (
            <Box key={index} sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: 'primary.main',
                  flexShrink: 0,
                }}
              >
                <IconComponent sx={{ fontSize: 24, color: 'white' }} />
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 0.5, lineHeight: 1.25 }}>
                  {benefit.title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
                  {benefit.description}
                </Typography>
              </Box>
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
}
