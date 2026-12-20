import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotificationPreferences } from './NotificationPreferences';

const mockUpdateMe = vi.fn();
let mockUser: { emailLikesEnabled: boolean; emailCommentsEnabled: boolean };
let mockUpdateError = false;

vi.mock('../../hooks/useMe', () => ({
  useMe: () => ({ data: mockUser, isPending: false, error: null }),
}));

vi.mock('./useUpdateMe', () => ({
  useUpdateMe: () => ({ mutate: mockUpdateMe, isPending: false, isError: mockUpdateError }),
}));

const likesSwitch = () => screen.getByRole('switch', { name: /likes one of my recipes/i });
const commentsSwitch = () => screen.getByRole('switch', { name: /comments on one of my recipes/i });

describe('NotificationPreferences', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = { emailLikesEnabled: true, emailCommentsEnabled: true };
    mockUpdateError = false;
  });

  it('reflects each stored preference independently', () => {
    mockUser = { emailLikesEnabled: true, emailCommentsEnabled: false };
    render(<NotificationPreferences />);

    expect((likesSwitch() as HTMLInputElement).checked).toBe(true);
    expect((commentsSwitch() as HTMLInputElement).checked).toBe(false);
  });

  it('turns comment emails off without touching like emails', () => {
    render(<NotificationPreferences />);
    fireEvent.click(commentsSwitch());

    expect(mockUpdateMe).toHaveBeenCalledWith({ emailCommentsEnabled: false });
  });

  it('turns like emails off with its own field', () => {
    render(<NotificationPreferences />);
    fireEvent.click(likesSwitch());

    expect(mockUpdateMe).toHaveBeenCalledWith({ emailLikesEnabled: false });
  });

  it('shows an error when the update fails', () => {
    mockUpdateError = true;
    render(<NotificationPreferences />);

    expect(screen.getByText(/failed to update notification preference/i)).toBeTruthy();
  });
});
