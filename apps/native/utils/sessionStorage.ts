import AsyncStorage from '@react-native-async-storage/async-storage';
import { toByteArray } from 'base64-js';
import {
  AESEncryptionKey,
  AESSealedData,
  aesDecryptAsync,
  aesEncryptAsync,
  CryptoDigestAlgorithm,
  digestStringAsync,
} from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const prefix = 'firebase-session-v1:';
const options = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

// Firebase keys contain characters SecureStore rejects. Separate keys also keep
// Firebase's startup availability probe independent of the real session.
async function keyName(record: string) {
  return (
    'firebase.' +
    (await digestStringAsync(CryptoDigestAlgorithm.SHA256, record))
  );
}

// Firebase sessions can exceed Keychain value limits. Only the AES key goes
// into SecureStore. Replace the original record in one AsyncStorage write.
async function write(record: string, value: string) {
  const name = await keyName(record);
  const saved = await SecureStore.getItemAsync(name, options);
  const key = saved
    ? await AESEncryptionKey.import(saved, 'hex')
    : await AESEncryptionKey.generate();
  const sealed = await aesEncryptAsync(new TextEncoder().encode(value), key);
  if (!saved)
    await SecureStore.setItemAsync(name, await key.encoded('hex'), options);
  await AsyncStorage.setItem(
    record,
    prefix + (await sealed.combined('base64')),
  );
}

async function read(record: string) {
  const stored = await AsyncStorage.getItem(record);
  if (stored === null) return null;
  const saved = await SecureStore.getItemAsync(await keyName(record), options);
  if (!stored.startsWith(prefix)) {
    // A crash between key creation and replacement can leave legacy JSON.
    // Never trust it once a key exists, even on the next launch.
    if (saved) {
      await AsyncStorage.removeItem(record);
      return null;
    }
    // The previous Firebase adapter wrote JSON. Never treat an unknown
    // ciphertext version as plaintext or hand it back before migration.
    try {
      JSON.parse(stored);
    } catch {
      return null;
    }
    try {
      await write(record, stored);
    } catch (error) {
      // A rejected write may already have committed. Only discard the
      // original plaintext, keeping any completed encrypted replacement.
      if ((await AsyncStorage.getItem(record)) === stored)
        await AsyncStorage.removeItem(record);
      throw error;
    }
    return stored;
  }

  if (!saved) return null; // A restored backup has no device key.
  const key = await AESEncryptionKey.import(saved, 'hex');
  try {
    // Android's native fromCombined expects bytes even though Expo's
    // JavaScript signature also permits a base64 string.
    const sealed = AESSealedData.fromCombined(
      toByteArray(stored.slice(prefix.length)),
    );
    return new TextDecoder().decode(await aesDecryptAsync(sealed, key));
  } catch {
    // A damaged record or failed authentication must never restore a session.
    return null;
  }
}

// Serialize migration, token rotation and sign-out so a delayed write cannot
// resurrect a removed session. A failed operation must not block later ones.
let tail = Promise.resolve();
function enqueue<T>(operation: () => Promise<T>) {
  const result = tail.then(operation);
  tail = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export const sessionStorage = {
  getItem: (record: string) => enqueue(() => read(record)),
  setItem: (record: string, value: string) =>
    enqueue(() => write(record, value)),
  removeItem: (record: string) =>
    enqueue(async () => {
      await AsyncStorage.removeItem(record);
      await SecureStore.deleteItemAsync(await keyName(record), options);
    }),
};
