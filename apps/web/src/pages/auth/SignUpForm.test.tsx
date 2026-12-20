import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

const signUp = vi.fn(() => Promise.resolve());
vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ signUp }),
}));

import { SignUpForm } from './SignUpForm';

function ShowLocation() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname + location.search}</div>;
}

async function signUpWith(redirectTo?: string) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={['/signup']}>
      <Routes>
        <Route path="/signup" element={<SignUpForm onSwitch={() => {}} redirectTo={redirectTo} />} />
        <Route path="/verify-email" element={<ShowLocation />} />
      </Routes>
    </MemoryRouter>,
  );
  await user.type(screen.getByLabelText('Email'), 'brewer@example.test');
  await user.type(screen.getByLabelText('Password'), 'hunter22');
  await user.type(screen.getByLabelText('Confirm Password'), 'hunter22');
  await user.click(screen.getByRole('button', { name: /sign up|create/i }));
  return screen.findByTestId('location');
}

describe('SignUpForm', () => {
  it('carries the return path to email verification', async () => {
    const location = await signUpWith('/tools/tosna30-calculator');
    expect(location).toHaveTextContent('/verify-email?redirect=%2Ftools%2Ftosna30-calculator');
  });

  it('goes to plain verification without a return path', async () => {
    const location = await signUpWith();
    expect(location).toHaveTextContent(/^\/verify-email$/);
  });
});
