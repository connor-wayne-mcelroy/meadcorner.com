import { Box } from '@mui/material';
import type { Step } from '../types';

interface StepDotsProps {
  step: Step;
}

export function StepDots({ step }: StepDotsProps) {
  return (
    <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
      {[0, 1, 2].map((i) => (
        <Box
          key={i}
          sx={{
            width: 14,
            height: 6,
            borderRadius: 999,
            bgcolor: i <= step ? 'primary.main' : 'grey.300',
            transition: 'background-color 0.2s ease',
          }}
        />
      ))}
    </Box>
  );
}
