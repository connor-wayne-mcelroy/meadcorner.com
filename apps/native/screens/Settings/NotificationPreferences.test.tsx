import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Alert } from 'react-native';
import { NotificationPreferences } from './NotificationPreferences';

let mockMe: { emailLikesEnabled: boolean; emailCommentsEnabled: boolean } | undefined;
const mockMutate = jest.fn();

jest.mock('@/hooks/useMe', () => ({
  useMe: () => ({ data: mockMe }),
}));
jest.mock('./useUpdateMe', () => ({
  useUpdateMe: () => ({ mutate: mockMutate, isPending: false }),
}));

function renderPrefs() {
  return render(
    <NotificationPreferences />,
  );
}

describe('NotificationPreferences', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockMe = { emailLikesEnabled: true, emailCommentsEnabled: true };
  });

  it('reflects each stored preference independently', () => {
    mockMe = { emailLikesEnabled: false, emailCommentsEnabled: true };
    renderPrefs();

    expect(screen.getByTestId('email-likes-switch').props.value).toBe(false);
    expect(screen.getByTestId('email-comments-switch').props.value).toBe(true);
  });

  it('turns comment emails off with its own field', () => {
    renderPrefs();
    fireEvent(screen.getByTestId('email-comments-switch'), 'valueChange', false);

    expect(mockMutate).toHaveBeenCalledWith({ emailCommentsEnabled: false }, expect.any(Object));
  });

  it('turns like emails off with its own field', () => {
    renderPrefs();
    fireEvent(screen.getByTestId('email-likes-switch'), 'valueChange', false);

    expect(mockMutate).toHaveBeenCalledWith({ emailLikesEnabled: false }, expect.any(Object));
  });

  it('alerts when the update fails', () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockMutate.mockImplementation((_patch, opts: { onError: () => void }) => opts.onError());
    renderPrefs();
    fireEvent(screen.getByTestId('email-comments-switch'), 'valueChange', false);

    expect(alertSpy).toHaveBeenCalledWith('Error', expect.stringMatching(/notification preference/i));
  });

  it('disables both switches until the profile loads', () => {
    mockMe = undefined;
    renderPrefs();

    expect(screen.getByTestId('email-likes-switch').props.disabled).toBe(true);
    expect(screen.getByTestId('email-comments-switch').props.disabled).toBe(true);
  });
});
