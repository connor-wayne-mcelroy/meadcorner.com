import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import McpPage from './McpPage';

afterEach(() => vi.unstubAllGlobals());

it('copies public instructions that work with or without web access', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(<McpPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Copy AI setup' }));
  expect(await screen.findByText(/Copied! Paste/)).toBeInTheDocument();
  const instructions = writeText.mock.calls[0][0];
  expect(instructions).toContain('https://www.journal.example.test/mcp-setup.txt');
  expect(instructions).toContain('https://mcp.journal.example.test/mcp');
  expect(instructions).toContain('https://www.journal.example.test/signup');
});

it('shows the setup instructions when the clipboard is unavailable', async () => {
  vi.stubGlobal('navigator', {});
  render(<McpPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Copy AI setup' }));
  expect(await screen.findByText(/Help me connect Batch Journal/)).toBeInTheDocument();
});

it('copies the remote server URL, separate from the guide and sign-in routes', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(<McpPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Copy URL' }));
  expect(writeText).toHaveBeenCalledWith('https://mcp.journal.example.test/mcp');
  expect(await screen.findByText('Server URL copied.')).toBeInTheDocument();
});

it('keeps the URL available for manual copy without clipboard access', async () => {
  vi.stubGlobal('navigator', {});
  render(<McpPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Copy URL' }));
  expect(await screen.findByText(/copy it manually/i)).toBeInTheDocument();
  expect(screen.getByText('https://mcp.journal.example.test/mcp')).toBeInTheDocument();
});
