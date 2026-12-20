import { Box, Button, Container, Divider, Link, Paper, Stack, Typography } from '@mui/material';
import { FavoriteBorder, OpenInNew } from '@mui/icons-material';
import { independent, supportEmail } from '../config/instance';
import { usePageMeta } from '../hooks/usePageMeta';

export default function SupportPage() {
  usePageMeta({
    title: 'Support Mead Corner',
    description: 'How we cover hosting and how you can help improve Mead Corner for everyone.',
    path: '/support',
  });

  // Only enable checkout after the maintainer has verified the recipient and payouts.
  const handle = import.meta.env.VITE_KOFI_HANDLE;
  const tipsEnabled = !independent && handle && /^[a-zA-Z0-9_]+$/.test(handle);

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 4, md: 8 } }}>
      <Stack spacing={3}>
        <Box>
          <FavoriteBorder color="primary" aria-hidden="true" sx={{ fontSize: 32, mb: 1 }} />
          <Typography variant="h4" component="h1" gutterBottom>Support Mead Corner</Typography>
          <Typography color="text.secondary">
            Mead Corner is free and open source. Everyone gets the same tools, from the
            first gravity reading to the last bottle label.
          </Typography>
        </Box>

        <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Stack spacing={2}>
            <Typography variant="h6" component="h2">Who pays for it?</Typography>
            <Typography>
              I cover the hosting and storage bills myself. {tipsEnabled
                ? 'If Mead Corner has helped you with a batch and you’d like to chip in, I’d really appreciate it.'
                : 'Thanks to everyone who’s helped keep Mead Corner running.'}
            </Typography>
            <Typography fontWeight={700}>— Connor</Typography>
            {tipsEnabled && (
              <>
                <Button
                  variant="contained"
                  size="large"
                  href={`https://ko-fi.com/${handle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  endIcon={<OpenInNew />}
                  sx={{ minHeight: 48 }}
                >
                  Chip in on Ko-fi
                </Button>
                <Typography variant="body2" color="text.secondary">
                  Choose a one-time or monthly tip on Ko-fi. Contributions are optional
                  and don’t unlock any features.
                </Typography>
              </>
            )}
          </Stack>
        </Paper>

        <Divider />
        <Stack spacing={1.5}>
          <Typography variant="h6" component="h2">Help improve the app</Typography>
          <Typography>
            Missing a calculator? Spotted a mistake in a recipe?{' '}
            <Link href={`mailto:${supportEmail}`}>Send us a note</Link>.
          </Typography>
          <Typography>
            If you’d like to build something,{' '}
            <Link href="https://github.com/connor-wayne-mcelroy/meadcorner.com/blob/main/CONTRIBUTING.md">
              read the contributor guide
            </Link>.
          </Typography>
        </Stack>
      </Stack>
    </Container>
  );
}
