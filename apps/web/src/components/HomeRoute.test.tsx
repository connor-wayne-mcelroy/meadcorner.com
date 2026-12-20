import { Suspense } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type FakeUser = { uid: string; emailVerified: boolean } | null;
let currentUser: FakeUser = null;

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ currentUser, loading: false }),
}));
vi.mock('../pages/batches', () => ({
  Batches: () => <div>Batch list</div>,
}));

import { HomeRoute } from './HomeRoute';

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/verify-email" element={<div>Verify page</div>} />
        </Routes>
      </Suspense>
    </MemoryRouter>,
  );
}

describe('HomeRoute', () => {
  beforeEach(() => {
    currentUser = null;
  });

  it('shows the landing page to visitors', () => {
    renderHome();
    expect(screen.getByRole('heading', { level: 1, name: 'Every batch, logged.' })).toBeInTheDocument();
    expect(screen.queryByText('Batch list')).not.toBeInTheDocument();
  });

  it('shows the batch list to a verified user', async () => {
    currentUser = { uid: 'u1', emailVerified: true };
    renderHome();
    expect(await screen.findByText('Batch list')).toBeInTheDocument();
  });

  it('still sends an unverified user to verify their email', async () => {
    currentUser = { uid: 'u1', emailVerified: false };
    renderHome();
    expect(await screen.findByText('Verify page')).toBeInTheDocument();
  });
});
