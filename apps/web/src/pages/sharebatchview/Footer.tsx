import { Box, Typography } from '@mui/material';

export function Footer() {
  return (
    <Box sx={{ mt: 6, textAlign: 'center' }}>
      <Typography variant="caption" color="text.secondary">
        Made with <b>Batch Journal</b>
      </Typography>
    </Box>
  );
} 