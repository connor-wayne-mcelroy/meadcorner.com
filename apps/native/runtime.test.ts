import { apiUrl, checkTestEmail, sandbox, usesSandbox } from './runtime';

jest.mock('expo-updates', () => ({ channel: 'production' }));

it('requires a production binary, release mode and no preview marker for hosted services', () => {
  expect(usesSandbox(false, 'production')).toBe(false);
  expect(usesSandbox(false, 'production', '1')).toBe(true);
  expect(usesSandbox(false, null)).toBe(true);
  expect(usesSandbox(false, 'preview')).toBe(true);
  expect(usesSandbox(true, 'production')).toBe(true);
});

it('forces local services during development and rejects real addresses', () => {
  expect(sandbox).toBe(true);
  expect(apiUrl).toEqual('http://127.0.0.1:5180/api');
  expect(() => checkTestEmail('someone@example.com')).toThrow(/synthetic/);
  expect(() => checkTestEmail('alex@example.test')).not.toThrow();
});
