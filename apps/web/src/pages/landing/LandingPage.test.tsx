import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CALCULATORS } from '../../constants/calculators';
import { LandingPage } from './LandingPage';

describe('LandingPage', () => {
  it('has one h1, the main sections and working sign-up links', () => {
    const { container } = render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: /claude & chatgpt guide/i })).toHaveAttribute('href', '/mcp');
    expect(screen.getByRole('button', { name: 'Copy AI setup' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /connect claude or chatgpt/i })).toHaveAttribute('href', '/mcp');
    for (const id of ['hydrometers', 'features', 'calculators']) {
      expect(container.querySelector(`section#${id}`)).not.toBeNull();
    }
    expect(screen.getByText('100% free. Open source. No ads.')).toBeInTheDocument();
    expect(container.querySelector('#pricing')).toBeNull();
    const signups = screen.getAllByRole('link', { name: 'Sign up' });
    expect(signups).toHaveLength(2);
    signups.forEach((link) => expect(link).toHaveAttribute('href', '/signup'));
  });

  it('links every calculator', () => {
    const { container } = render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );
    const section = container.querySelector('section#calculators') as HTMLElement;
    for (const calc of CALCULATORS) {
      expect(within(section).getByRole('link', { name: new RegExp(calc.name) })).toHaveAttribute('href', calc.path);
    }
  });

  it('labels the store links', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'App Store' })).toHaveAttribute('href', expect.stringContaining('apps.apple.com'));
    expect(screen.getByRole('link', { name: 'Google Play' })).toHaveAttribute('href', expect.stringContaining('play.google.com'));
  });
});
