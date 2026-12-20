import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getStorage, connectStorageEmulator } from 'firebase/storage';

if (location.origin !== 'http://127.0.0.1:5180') throw Error('Open the local sandbox on 127.0.0.1:5180');
export const app = initializeApp({
  projectId: 'demo-meadcorner',
  apiKey: 'demo-local-only',
  storageBucket: 'demo-meadcorner.firebasestorage.app',
});
export const auth = getAuth(app);
connectAuthEmulator(auth, 'http://127.0.0.1:9099');
export const storage = getStorage(app);
connectStorageEmulator(storage, '127.0.0.1', 9199);
