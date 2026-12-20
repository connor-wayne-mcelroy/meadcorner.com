import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import React from 'react';
import { Keyboard } from 'react-native';
import { SignInScreen } from './SignIn';
import { SignUpScreen } from './SignUp';

const mockSignIn = jest.fn();
const mockSignUp = jest.fn();
jest.mock('@/hooks/useAuthContext', () => ({
  useAuthContext: () => ({ signIn: mockSignIn, signUp: mockSignUp }),
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: jest.requireActual('react-native').View,
}));

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.restoreAllMocks());

it('preserves the password when revealing it and submits from the keyboard', async () => {
  render(<SignInScreen />);
  fireEvent.changeText(screen.getByLabelText('Email'), 'test@example.com');
  fireEvent.changeText(screen.getByLabelText('Password'), 'my password');
  fireEvent.press(screen.getByLabelText('Show password'));
  expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(false);
  fireEvent(screen.getByLabelText('Password'), 'submitEditing');
  await waitFor(() => expect(mockSignIn).toHaveBeenCalledWith('test@example.com', 'my password'));
});

it('identifies the sandbox on the sign-in screen', () => {
  render(<SignInScreen />);
  expect(screen.getByText(/Local sandbox.*alex@example.test/)).toBeTruthy();
});

it('keeps recovery and account creation reachable', () => {
  render(<SignInScreen />);
  fireEvent.press(screen.getByText('Forgot password?'));
  expect(router.push).toHaveBeenCalledWith('/forgot-password');
  fireEvent.press(screen.getByText('Create account'));
  expect(router.replace).toHaveBeenCalledWith('/sign-up');
});

it('checks confirmation and submits from the dock with the keyboard visible', async () => {
  jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
  render(<SignUpScreen />);
  fireEvent.changeText(screen.getByLabelText('Email'), 'test@example.com');
  fireEvent.changeText(screen.getByLabelText('Password'), 'abcdef');
  fireEvent.changeText(screen.getByLabelText('Confirm password'), 'abcdeg');
  fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
  expect(await screen.findByText("Passwords don't match")).toBeTruthy();
  expect(mockSignUp).not.toHaveBeenCalled();
  fireEvent.changeText(screen.getByLabelText('Confirm password'), 'abcdef');
  fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
  await waitFor(() => expect(mockSignUp).toHaveBeenCalledWith('test@example.com', 'abcdef'));
});
