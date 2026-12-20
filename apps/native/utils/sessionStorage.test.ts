import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { sessionStorage } from './sessionStorage';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const mockKeys = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 6,
  getItemAsync: jest.fn(async (key: string) => mockKeys.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockKeys.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockKeys.delete(key);
  }),
}));

// Use Node's authenticated encryption for the native boundary in Jest.
jest.mock('expo-crypto', () => {
  const crypto = jest.requireActual('node:crypto');
  const wrap = (bytes: Buffer) => ({
    bytes,
    encoded: () => bytes.toString('hex'),
  });
  return {
    CryptoDigestAlgorithm: { SHA256: 'sha256' },
    digestStringAsync: (algorithm: string, value: string) =>
      crypto.createHash(algorithm).update(value).digest('hex'),
    AESEncryptionKey: {
      generate: () => wrap(crypto.randomBytes(32)),
      import: (value: string) => wrap(Buffer.from(value, 'hex')),
    },
    AESSealedData: {
      fromCombined: (data: Uint8Array) => {
        if (!(data instanceof Uint8Array)) throw new TypeError('Expected bytes');
        return Buffer.from(data);
      },
    },
    aesEncryptAsync: (data: Uint8Array, key: { bytes: Buffer }) => {
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv('aes-256-gcm', key.bytes, iv);
      const sealed = Buffer.concat([
        iv,
        cipher.update(data),
        cipher.final(),
        cipher.getAuthTag(),
      ]);
      return { combined: () => sealed.toString('base64') };
    },
    aesDecryptAsync: (data: Buffer, key: { bytes: Buffer }) => {
      const decipher = crypto.createDecipheriv(
        'aes-256-gcm',
        key.bytes,
        data.subarray(0, 12),
      );
      decipher.setAuthTag(data.subarray(-16));
      return Buffer.concat([
        decipher.update(data.subarray(12, -16)),
        decipher.final(),
      ]);
    },
  };
});

const record = 'firebase:authUser:example:[DEFAULT]';
const value = JSON.stringify({
  name: '🍯'.repeat(2048),
  token: 'sample-session',
});
beforeEach(async () => {
  mockKeys.clear();
  await AsyncStorage.clear();
});

it('migrates a large legacy session and retains only ciphertext outside SecureStore', async () => {
  await AsyncStorage.setItem(record, value);
  expect(await sessionStorage.getItem(record)).toBe(value);
  expect(await AsyncStorage.getItem(record)).not.toContain('sample-session');
  expect([...mockKeys.values()][0]).toHaveLength(64);
  expect(await sessionStorage.getItem(record)).toBe(value);
});

it('keeps the Firebase availability probe independent and serializes sign-out', async () => {
  await sessionStorage.setItem(record, value);
  await sessionStorage.setItem('probe', '1');
  await sessionStorage.removeItem('probe');
  expect(await sessionStorage.getItem(record)).toBe(value);
  await Promise.all([
    sessionStorage.setItem(record, value),
    sessionStorage.removeItem(record),
  ]);
  expect(mockKeys.size).toBe(0);
  expect(await AsyncStorage.getItem(record)).toBeNull();
});

it('fails closed on corruption or loss of the device key', async () => {
  await sessionStorage.setItem(record, value);
  const ciphertext = (await AsyncStorage.getItem(record))!;
  await AsyncStorage.setItem(record, ciphertext.slice(0, -8));
  expect(await sessionStorage.getItem(record)).toBeNull();
  await AsyncStorage.setItem(record, ciphertext);
  mockKeys.clear();
  expect(await sessionStorage.getItem(record)).toBeNull();
});

it('never writes plaintext on a keychain failure and permits a later retry', async () => {
  jest
    .mocked(SecureStore.setItemAsync)
    .mockRejectedValueOnce(new Error('locked'));
  await expect(sessionStorage.setItem(record, value)).rejects.toThrow('locked');
  expect(await AsyncStorage.getItem(record)).toBeNull();
  await sessionStorage.setItem(record, value);
  expect(await sessionStorage.getItem(record)).toBe(value);
});

it('rejects a plaintext replacement after migration', async () => {
  await sessionStorage.setItem(record, value);
  await AsyncStorage.setItem(record, value);
  expect(await sessionStorage.getItem(record)).toBeNull();
  expect(await AsyncStorage.getItem(record)).toBeNull();
});

it('cleans up after a failed migration and allows fresh sign-in', async () => {
  await AsyncStorage.setItem(record, value);
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('full'));
  await expect(sessionStorage.getItem(record)).rejects.toThrow('full');
  expect(mockKeys.size).toBe(1);
  expect(await AsyncStorage.getItem(record)).toBeNull();
  await sessionStorage.setItem(record, value);
  expect(await sessionStorage.getItem(record)).toBe(value);
});

it('retries cleanup on restart if removal also failed', async () => {
  await AsyncStorage.setItem(record, value);
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('full'));
  jest.mocked(AsyncStorage.removeItem).mockRejectedValueOnce(new Error('busy'));
  await expect(sessionStorage.getItem(record)).rejects.toThrow('busy');
  expect(await sessionStorage.getItem(record)).toBeNull();
  expect(await AsyncStorage.getItem(record)).toBeNull();
});
