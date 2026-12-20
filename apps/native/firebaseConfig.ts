import { hosted, sandbox } from '@/runtime';
import { initializeApp } from 'firebase/app';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

import { sessionStorage } from './utils/sessionStorage';
import { connectAuthEmulator, initializeAuth } from 'firebase/auth';
import { getReactNativePersistence } from '@firebase/auth';

const firebaseConfig = hosted?.firebase ?? {
  apiKey: 'demo-local-only',
  projectId: 'demo-meadcorner',
  storageBucket: 'demo-meadcorner.firebasestorage.app',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services with encrypted persistence
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(sessionStorage),
});

export const storage = getStorage(app);

if (sandbox) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099');
  connectStorageEmulator(storage, '127.0.0.1', 9199);
}

export default app; 
