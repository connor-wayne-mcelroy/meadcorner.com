import { initializeApp } from 'firebase/app';
import { getReactNativePersistence } from '@firebase/auth';
import { sessionStorage } from './utils/sessionStorage';
import { connectAuthEmulator, initializeAuth } from 'firebase/auth';
import { connectStorageEmulator } from 'firebase/storage';
import { auth, storage } from './firebaseConfig';

jest.mock('firebase/app', () => ({ initializeApp: jest.fn(() => ({})) }));
jest.mock('firebase/auth', () => ({
  initializeAuth: jest.fn(() => ({})),
  connectAuthEmulator: jest.fn(),
}));
jest.mock('@firebase/auth', () => ({
  getReactNativePersistence: jest.fn(() => ({ type: 'LOCAL' })),
}));
jest.mock('./utils/sessionStorage', () => ({ sessionStorage: {} }));
jest.mock('firebase/storage', () => ({
  getStorage: () => ({}),
  connectStorageEmulator: jest.fn(),
}));

it('uses a separate demo identity and both emulators in development', () => {
  expect(initializeApp).toHaveBeenCalledWith({
    apiKey: 'demo-local-only',
    projectId: 'demo-meadcorner',
    storageBucket: 'demo-meadcorner.firebasestorage.app',
  });
  expect(connectAuthEmulator).toHaveBeenCalledWith(auth, 'http://127.0.0.1:9099');
  expect(connectStorageEmulator).toHaveBeenCalledWith(storage, '127.0.0.1', 9199);
});

it('initializes Firebase Auth with encrypted session persistence', () => {
  expect(getReactNativePersistence).toHaveBeenCalledWith(sessionStorage);
  expect(initializeAuth).toHaveBeenCalledWith(expect.anything(), {
    persistence: jest.mocked(getReactNativePersistence).mock.results[0].value,
  });
});
