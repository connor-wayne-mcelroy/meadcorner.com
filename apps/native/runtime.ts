import { channel } from 'expo-updates';

// Only a production binary on its assigned channel may use hosted services.
// Development clients can open release-mode bundles, where __DEV__ is false.
export function usesSandbox(dev: boolean, buildChannel: string | null, preview?: string) {
  return dev || buildChannel !== 'production' || preview === '1';
}

export const sandbox = usesSandbox(__DEV__, channel, process.env.EXPO_PUBLIC_SANDBOX === '0' ? '0' : '1');
export const webOrigin = sandbox ? 'http://127.0.0.1:5180' : 'https://www.journal.example.test';
// Keep a literal preview check here so Metro can omit even the public hosted
// settings at export. The channel guard remains necessary for development clients.
export const hosted = process.env.EXPO_PUBLIC_SANDBOX === '1' || sandbox ? undefined : {
  api: process.env.EXPO_PUBLIC_API_URL,
  share: process.env.EXPO_PUBLIC_SHARE_BASE_URL,
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
  },
};
export const apiUrl = sandbox ? webOrigin + '/api' : hosted?.api;

export function checkTestEmail(email: string) {
  if (sandbox && !email.trim().toLowerCase().endsWith('@example.test')) {
    throw new Error('Use a synthetic @example.test address in the local sandbox.');
  }
}
