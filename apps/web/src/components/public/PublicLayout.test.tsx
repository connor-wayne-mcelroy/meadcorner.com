import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let currentUser: { uid: string; emailVerified: boolean } | null = null;

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ currentUser, loading: false }),
}));

import { PublicLayout } from './PublicLayout';

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={['/tools']}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/tools" element={<p>tools</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

const sectionLinks = () =>
  screen.queryAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/#'));

describe('PublicLayout', () => {
  beforeEach(() => {
    currentUser = null;
  });

  it('links signed-out visitors to the landing page sections', () => {
    renderLayout();
    expect(screen.getByRole('link', { name: 'Support Mead Corner' }).getAttribute('href')).toBe('/support');
    expect(screen.queryByRole('link', { name: /pricing/i })).toBeNull();
    expect(screen.getAllByRole('link', { name: 'Sign up' })).toHaveLength(2);
    expect(sectionLinks().map((a) => a.getAttribute('href'))).toEqual(
      expect.arrayContaining(['/#features', '/#hydrometers']),
    );
  });

  // "/" is the app (or /verify-email) once signed in, so those links would
  // never reach their sections.
  it.each([true, false])('drops landing section links when signed in (verified: %s)', (emailVerified) => {
    currentUser = { uid: 'u1', emailVerified };
    renderLayout();
    expect(sectionLinks()).toHaveLength(0);
    expect(screen.getAllByRole('link', { name: /open the app/i }).length).toBeGreaterThan(0);
  });

  it('brings header sign-in and sign-up back to the page they started from', () => {
    renderLayout();
    const header = screen.getByRole('banner');
    const hrefs = [...header.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(expect.arrayContaining(['/signin?redirect=%2Ftools', '/signup?redirect=%2Ftools']));
  });
});
