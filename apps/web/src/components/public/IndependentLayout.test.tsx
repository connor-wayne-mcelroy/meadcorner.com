import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { PublicLayout } from './PublicLayout';
import { AiSetup } from '../AiSetup';
import { AiAppsLink } from '../AiAppsLink';
import { FeedbackPage } from '../../pages/feedback';

vi.mock('../../config/instance', () => ({
  independent: true, supportEmail: 'operator@example.test',
}));
vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ currentUser: null, loading: false }),
}));

it('keeps independent accounts separate from the official mobile apps and AI connector', () => {
  render(
    <MemoryRouter>
      <PublicLayout />
      <AiSetup />
      <AiAppsLink />
      <FeedbackPage />
    </MemoryRouter>
  );
  const links = screen.getAllByRole('link').map(link => link.getAttribute('href'));
  expect(links).toContain('mailto:operator@example.test');
  expect(links).not.toContain('/mcp');
  expect(links).not.toContain('/support');
  expect(links.join(' ')).not.toMatch(/apps\.apple\.com|play\.google\.com|mailto:hello@meadcorner/);
  expect(screen.queryByText(/copy AI setup/i)).toBeNull();
});
