import { afterEach, describe, expect, it, vi } from 'vitest';
import { isAllowedOrigin } from './cors.js';

const production = ['https://www.journal.example.test', 'https://journal.example.test'];
const staging = [
  'https://preview.journal.example.test',
  'https://mead-corner-git-fix-web-redire-83c21b-sandbox-preview.vercel.app',
  'https://mead-corner-abc123def-sandbox-preview.vercel.app',
];
const local = ['http://localhost:5173'];
const rejected = [
  'https://app.journal.example.test',
  'http://www.journal.example.test',
  'https://eviljournal.example.test',
  'https://www.journal.example.test.evil.com',
  'https://www.journal.example.test:8443',
  'https://evil-sandbox-preview.vercel.app',
  'http://mead-corner-git-x-sandbox-preview.vercel.app',
  'https://mead-corner-git-x-sandbox-preview.vercel.app.evil.com',
  'http://localhost:3000',
  'null',
];

describe('isAllowedOrigin', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    { environment: 'production', allowed: production },
    { environment: 'staging', allowed: staging },
    { environment: 'unknown', allowed: [] },
    { environment: undefined, allowed: local },
  ])('isolates origins for $environment', ({ environment, allowed }) => {
    vi.stubEnv('RAILWAY_ENVIRONMENT_NAME', environment);
    for (const origin of [...production, ...staging, ...local, ...rejected]) {
      expect(isAllowedOrigin(origin), origin).toBe(allowed.includes(origin));
    }
  });

  it('does not allow localhost on an unconfigured production server', () => {
    vi.stubEnv('RAILWAY_ENVIRONMENT_NAME', undefined);
    vi.stubEnv('NODE_ENV', 'production');
    expect(isAllowedOrigin(local[0])).toBe(false);
  });
});
