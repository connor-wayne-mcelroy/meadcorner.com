import { useState } from 'react';
import { ContentCopy } from '@mui/icons-material';
import { Box, Button, Container, Link, Paper, Stack, Typography } from '@mui/material';
import { usePageMeta } from '../hooks/usePageMeta';

import { AiSetup, serverUrl } from '../components/AiSetup';

export default function McpPage() {
  usePageMeta({
    title: 'Connect Claude or ChatGPT with MCP | Batch Journal',
    description: 'Connect your Batch Journal journal to an AI app with MCP. Review fermentation trends, log gravity readings and add tasting notes from a chat.',
    path: '/mcp',
  });
  const [feedback, setFeedback] = useState('');

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(serverUrl);
      setFeedback('Server URL copied.');
    } catch {
      setFeedback('Select the server URL above and copy it manually.');
    }
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 6 } }}>
      <Stack spacing={4}>
        <Box>
          <Typography variant="overline" color="text.secondary">AI apps · MCP</Typography>
          <Typography variant="h4" component="h1" gutterBottom>Chat with your batch journal</Typography>
          <Typography>
            Ask Claude or ChatGPT how your latest mead is fermenting, or log a reading while
            you’re at the fermenter. Batch Journal connects to compatible AI apps through the
            Model Context Protocol (MCP).
          </Typography>
        </Box>
        <AiSetup showGuide={false} />
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h6" component="h2" gutterBottom>MCP server URL</Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
            <Box component="code" sx={{ flex: 1, overflowWrap: 'anywhere', userSelect: 'all' }}>
              {serverUrl}
            </Box>
            <Button variant="contained" startIcon={<ContentCopy />} onClick={copyUrl}>Copy URL</Button>
          </Stack>
          <Typography role="status" variant="body2" sx={{ mt: feedback ? 1 : 0 }}>{feedback}</Typography>
        </Paper>
        <Box>
          <Typography variant="h5" component="h2" gutterBottom>Connect your AI app</Typography>
          <Stack component="ol" spacing={2} sx={{ pl: 3 }}>
            <Box component="li">
              Start in your AI app. Available options depend on your AI provider’s plan and workspace permissions.
              <Typography sx={{ mt: 1 }}>
                <Link href="https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities">Claude</Link>
                {' '}· Open Customize → Connectors → Add → Custom → Web.
              </Typography>
              <Typography sx={{ mt: 1 }}>
                <Link href="https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt">ChatGPT</Link>
                {' '}· On the web, open Plugins → + → Add custom MCP server. On older layouts, look under Settings → Apps → Create.
              </Typography>
            </Box>
            <Box component="li">
              Name the connection <strong>Batch Journal</strong> and paste the server URL above.
              Choose OAuth if asked how to sign in.
            </Box>
            <Box component="li">
              Sign in with your verified Batch Journal account. Check the app name and permissions
              before approving access, then enable Batch Journal in your chat.
            </Box>
          </Stack>
          <Typography color="text.secondary">
            Only connect apps you trust. They can read private batch data and make changes,
            including deleting journal entries. Review proposed changes before approving them.
          </Typography>
        </Box>
        <Box>
          <Typography variant="h5" component="h2" gutterBottom>Try it in a chat</Typography>
          <Stack spacing={1.5} sx={{ borderLeft: 3, borderColor: 'primary.main', pl: 2 }}>
            <Typography>“Which of my active batches had the biggest drop in gravity this week?”</Typography>
            <Typography>“Log a gravity of 1.012 for my blackberry mead today.”</Typography>
            <Typography>“Compare the tasting notes from my last two traditional meads.”</Typography>
          </Stack>
        </Box>
      </Stack>
    </Container>
  );
}
