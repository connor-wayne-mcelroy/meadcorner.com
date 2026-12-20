import { independent } from '../../config/instance';
import { Button, Stack, type SxProps, type Theme } from '@mui/material';
import { Apple, Android } from '@mui/icons-material';
import { trackEvent } from '../../hooks/useGoogleAnalytics';
import { APP_STORE_URL, GOOGLE_PLAY_URL } from './externalLinks';

interface StoreLinksProps {
  /** Where on the site these links sit, for analytics. */
  location: string;
  size?: 'small' | 'medium';
  sx?: SxProps<Theme>;
}

// App Store and Google Play links with accessible names (the icons alone
// don't say where they go).
export function StoreLinks({ location, size = 'medium', sx }: StoreLinksProps) {
  if (independent) return null;
  return (
    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={sx}>
      <Button
        variant="outlined"
        color="inherit"
        size={size}
        href={APP_STORE_URL}
        target="_blank"
        rel="noopener"
        startIcon={<Apple />}
        onClick={() => trackEvent('store_click', 'marketing', `app_store:${location}`)}
        sx={{ borderColor: 'divider' }}
      >
        App Store
      </Button>
      <Button
        variant="outlined"
        color="inherit"
        size={size}
        href={GOOGLE_PLAY_URL}
        target="_blank"
        rel="noopener"
        startIcon={<Android />}
        onClick={() => trackEvent('store_click', 'marketing', `google_play:${location}`)}
        sx={{ borderColor: 'divider' }}
      >
        Google Play
      </Button>
    </Stack>
  );
}
