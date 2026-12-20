import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { User } from 'firebase/auth';
import { ChangeEmailDialog } from './ChangeEmailDialog';

vi.mock('firebase/auth', () => ({
  EmailAuthProvider: { credential: vi.fn(() => 'mock-credential') },
  reauthenticateWithCredential: vi.fn(),
  verifyBeforeUpdateEmail: vi.fn(),
}));

import { reauthenticateWithCredential, verifyBeforeUpdateEmail } from 'firebase/auth';

const mockUser = { email: 'old@example.com' } as User;

function fillAndSubmit(newEmail: string, password: string) {
  fireEvent.change(screen.getByLabelText(/new email address/i), {
    target: { value: newEmail },
  });
  fireEvent.change(screen.getByLabelText(/current password/i), {
    target: { value: password },
  });
  fireEvent.click(screen.getByRole('button', { name: /send verification link/i }));
}

describe('ChangeEmailDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a verification link and shows confirmation', async () => {
    vi.mocked(reauthenticateWithCredential).mockResolvedValue(undefined as never);
    vi.mocked(verifyBeforeUpdateEmail).mockResolvedValue(undefined);

    render(<ChangeEmailDialog open onClose={() => {}} currentUser={mockUser} />);
    fillAndSubmit('new@example.com', 'hunter22');

    await waitFor(() => {
      expect(screen.getByText(/verification link sent to/i)).toBeTruthy();
    });
    expect(reauthenticateWithCredential).toHaveBeenCalledWith(mockUser, 'mock-credential');
    expect(verifyBeforeUpdateEmail).toHaveBeenCalledWith(mockUser, 'new@example.com');
  });

  it('rejects the current email address without calling firebase', async () => {
    render(<ChangeEmailDialog open onClose={() => {}} currentUser={mockUser} />);
    fillAndSubmit('OLD@example.com', 'hunter22');

    await waitFor(() => {
      expect(screen.getByText(/already your current email/i)).toBeTruthy();
    });
    expect(reauthenticateWithCredential).not.toHaveBeenCalled();
    expect(verifyBeforeUpdateEmail).not.toHaveBeenCalled();
  });

  it('shows a friendly message for a wrong password', async () => {
    vi.mocked(reauthenticateWithCredential).mockRejectedValue({
      code: 'auth/invalid-credential',
    });

    render(<ChangeEmailDialog open onClose={() => {}} currentUser={mockUser} />);
    fillAndSubmit('new@example.com', 'wrong-password');

    await waitFor(() => {
      expect(screen.getByText(/incorrect password/i)).toBeTruthy();
    });
    expect(verifyBeforeUpdateEmail).not.toHaveBeenCalled();
  });
});
