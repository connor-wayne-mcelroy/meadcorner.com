import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import SupportPage from './SupportPage';

afterEach(() => vi.unstubAllEnvs());

it('links directly to the configured Ko-fi profile without sending a referrer', () => {
  vi.stubEnv('VITE_KOFI_HANDLE', 'example_creator');
  render(<SupportPage />);
  const link = screen.getByRole('link', { name: /Chip in on Ko-fi/i });
  expect(link.getAttribute('href')).toBe('https://ko-fi.com/example_creator');
  expect(link.getAttribute('rel')).toContain('noreferrer');
  expect(screen.getByText(/one-time or monthly/)).toBeTruthy();
});

it.each(['', '../wrong', 'https://example.org', 'name?redirect=other'])(
  'leaves feedback and contribution links available without a valid handle (%s)',
  handle => {
    vi.stubEnv('VITE_KOFI_HANDLE', handle);
    render(<SupportPage />);
    expect(screen.queryByText(/Ko-fi/i)).toBeNull();
    expect(screen.getByRole('link', { name: /contributor guide/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Send us a note/ })).toBeTruthy();
  },
);
