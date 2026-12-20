import { independent } from '../config/instance';
import { ArrowForward, AutoAwesome } from '@mui/icons-material';
import { Box, Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

export function AiAppsLink() {
  if (independent) return null;
  return (
    <Link
      component={RouterLink}
      to="/mcp"
      underline="none"
      color="inherit"
      sx={{
        display: 'flex', alignItems: 'center', gap: 2, mt: 4, p: { xs: 2, sm: 3 },
        border: 1, borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper',
        '&:hover': { borderColor: 'primary.main' },
      }}
    >
      <AutoAwesome color="primary" />
      <Box flex={1}>
        <Typography component="h2" variant="h6">Connect Claude or ChatGPT</Typography>
        <Typography color="text.secondary">
          Ask about your batches or log a gravity reading from a chat. See how to set up MCP.
        </Typography>
      </Box>
      <ArrowForward />
    </Link>
  );
}
