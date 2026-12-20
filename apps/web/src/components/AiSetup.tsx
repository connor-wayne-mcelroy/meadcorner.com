import { independent } from '../config/instance';
import { useState } from 'react';
import { ContentCopy } from '@mui/icons-material';
import { Box, Button, Link, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

export const serverUrl = 'https://mcp.journal.example.test/mcp';
const instructions = [
  'Help me connect Batch Journal to this chat. If it’s already connected, skip setup.',
  'Read https://www.journal.example.test/mcp-setup.txt if you can.',
  'Otherwise guide me through adding Batch Journal as a remote MCP server at ' + serverUrl + ' with OAuth.',
  'I can sign up at https://www.journal.example.test/signup or sign in with my existing account in the browser.',
  'If this app doesn’t support that, point me to https://www.journal.example.test/mcp.',
  'Never ask for credentials or codes. Ask before reading my batches and make no changes during setup.',
].join(' ');

export function AiSetup({ showGuide = true }: { showGuide?: boolean }) {
  const [result, setResult] = useState<'copied' | 'manual'>();

  if (independent) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(instructions);
      setResult('copied');
    } catch {
      setResult('manual');
    }
  }

  return (
    <Box>
      <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1.5}>
        <Button size="small" variant="outlined" startIcon={<ContentCopy />} onClick={copy}>
          Copy AI setup
        </Button>
        {showGuide && (
          <Link component={RouterLink} to="/mcp" variant="body2" fontWeight={600}>
            Claude &amp; ChatGPT guide
          </Link>
        )}
      </Stack>
      <Typography role="status" variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        {result === 'manual' ? 'Copy the instructions below and paste them into your AI chat.'
          : result === 'copied' ? 'Copied! Paste the instructions into your AI chat.'
          : 'Paste the instructions into your AI chat to get started.'}
      </Typography>
      {result === 'manual' && (
        <Typography variant="body2" sx={{ mt: 1, userSelect: 'all', overflowWrap: 'anywhere' }}>
          {instructions}
        </Typography>
      )}
    </Box>
  );
}
