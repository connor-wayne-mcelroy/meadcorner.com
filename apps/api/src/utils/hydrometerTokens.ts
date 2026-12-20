import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { generateSecureToken } from './tokens.js';

// Ingest tokens are the only credential on the public /hooks endpoints, so
// they are stored two ways: a SHA-256 hash for lookup at ingest, and AES-256-GCM
// ciphertext (key from HYDROMETER_TOKEN_KEY) so setup can show the same URL
// again. A database leak alone therefore doesn't hand out write credentials.

const TOKEN_LENGTH = 32;
const TOKEN_PATTERN = /^[a-f0-9]{32}$/;
const CIPHERTEXT_VERSION = 'v1';

export function generateIngestToken(): string {
  return generateSecureToken(TOKEN_LENGTH);
}

// Cheap shape check run before any database work, so random paths can't turn
// into lookups.
export function isWellFormedIngestToken(token: string): boolean {
  return TOKEN_PATTERN.test(token);
}

export function hashIngestToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function loadKey(rawKey: string | undefined = process.env.HYDROMETER_TOKEN_KEY): Buffer {
  if (!rawKey) {
    throw new Error('HYDROMETER_TOKEN_KEY is not configured');
  }
  // Accept 64 hex chars or base64; both must decode to exactly 32 bytes.
  const key = /^[a-f0-9]{64}$/i.test(rawKey)
    ? Buffer.from(rawKey, 'hex')
    : Buffer.from(rawKey, 'base64');
  if (key.length !== 32) {
    throw new Error('HYDROMETER_TOKEN_KEY must decode to 32 bytes (64 hex chars or base64)');
  }
  return key;
}

export function encryptIngestToken(token: string, rawKey?: string): string {
  const key = loadKey(rawKey);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
  const ciphertext = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [CIPHERTEXT_VERSION, iv.toString('base64'), tag.toString('base64'), ciphertext.toString('base64')].join(':');
}

export function decryptIngestToken(payload: string, rawKey?: string): string {
  const [version, ivB64, tagB64, ciphertextB64] = payload.split(':');
  if (version !== CIPHERTEXT_VERSION || !ivB64 || !tagB64 || !ciphertextB64) {
    throw new Error('Unrecognized ingest token ciphertext');
  }
  const key = loadKey(rawKey);
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64'), { authTagLength: 16 });
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextB64, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}
