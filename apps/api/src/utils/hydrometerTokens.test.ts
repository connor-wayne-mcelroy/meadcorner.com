import { randomBytes } from 'crypto';
import { describe, expect, it } from 'vitest';
import {
  decryptIngestToken,
  encryptIngestToken,
  generateIngestToken,
  hashIngestToken,
  isWellFormedIngestToken,
} from './hydrometerTokens.js';

const hexKey = randomBytes(32).toString('hex');
const base64Key = randomBytes(32).toString('base64');

describe('hydrometer ingest tokens', () => {
  it('generates well-formed 32-char hex tokens', () => {
    const token = generateIngestToken();
    expect(isWellFormedIngestToken(token)).toBe(true);
    expect(generateIngestToken()).not.toBe(token);
  });

  it('rejects malformed tokens', () => {
    expect(isWellFormedIngestToken('')).toBe(false);
    expect(isWellFormedIngestToken('A'.repeat(32))).toBe(false);
    expect(isWellFormedIngestToken('a'.repeat(31))).toBe(false);
    expect(isWellFormedIngestToken('a'.repeat(33))).toBe(false);
    expect(isWellFormedIngestToken('../../etc/passwd')).toBe(false);
  });

  it('hashes deterministically', () => {
    const token = generateIngestToken();
    expect(hashIngestToken(token)).toBe(hashIngestToken(token));
    expect(hashIngestToken(token)).toMatch(/^[a-f0-9]{64}$/);
  });

  it('round-trips through encryption with hex and base64 keys', () => {
    const token = generateIngestToken();
    for (const key of [hexKey, base64Key]) {
      const ciphertext = encryptIngestToken(token, key);
      expect(ciphertext).not.toContain(token);
      expect(decryptIngestToken(ciphertext, key)).toBe(token);
    }
  });

  it('uses a fresh IV each time', () => {
    const token = generateIngestToken();
    expect(encryptIngestToken(token, hexKey)).not.toBe(encryptIngestToken(token, hexKey));
  });

  it('fails to decrypt with the wrong key or tampered ciphertext', () => {
    const ciphertext = encryptIngestToken(generateIngestToken(), hexKey);
    expect(() => decryptIngestToken(ciphertext, base64Key)).toThrow();
    const [v, iv, tag, body] = ciphertext.split(':');
    const flipped = Buffer.from(body, 'base64');
    flipped[0] ^= 0xff;
    expect(() => decryptIngestToken([v, iv, tag, flipped.toString('base64')].join(':'), hexKey)).toThrow();
  });

  it('refuses missing or wrong-length keys', () => {
    expect(() => encryptIngestToken('x', '')).toThrow(/not configured/);
    expect(() => encryptIngestToken('x', randomBytes(16).toString('hex'))).toThrow(/32 bytes/);
  });
});
