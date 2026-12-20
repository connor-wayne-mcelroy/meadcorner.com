import { Hono } from 'hono';
import { afterEach, expect, it, vi } from 'vitest';
import type { Variables } from '../types.js';
import { logReference } from '../utils/logReference.js';
import usersRouter from './users.js';

const mocks = vi.hoisted(() => ({
  files: vi.fn(), subscriber: vi.fn(), auth: vi.fn(),
}));
vi.mock('../drizzleClient.js', () => ({
  db: { delete: () => ({ where: async () => {} }) },
}));
vi.mock('../firebaseAdmin.js', () => ({
  admin: {
    auth: () => ({ deleteUser: mocks.auth }),
    storage: () => ({ bucket: () => ({ deleteFiles: mocks.files }) }),
  },
}));
vi.mock('../services/legacyCustomerCleanup.js', () => ({
  deleteRevenueCatSubscriber: mocks.subscriber,
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it('can correlate cleanup failures without logging the account or provider messages', async () => {
  const id = 'synthetic-private-account';
  vi.stubEnv('FIREBASE_STORAGE_BUCKET', 'example.test');
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  mocks.files.mockRejectedValueOnce(new Error('private object name'));
  mocks.subscriber.mockRejectedValueOnce(new Error('private provider response'));
  const app = new Hono<{ Variables: Variables }>();
  app.use('*', async (c, next) => {
    c.set('user', { id, email: null });
    await next();
  });
  app.route('/', usersRouter);
  const res = await app.request('/me', { method: 'DELETE' });
  expect(res.status).toBe(200);
  expect(mocks.auth).toHaveBeenCalledWith(id);
  expect(mocks.files).toHaveBeenCalledWith({ prefix: 'user_uploads/' + id + '/' });
  expect(mocks.subscriber).toHaveBeenCalledWith(id);
  const ref = logReference('cleanup', id);
  expect(ref).toMatch(/^[a-f0-9]{32}$/);
  expect(ref).not.toBe(logReference('purchase', id));
  expect(errors.mock.calls).toEqual([
    ['[Account] Could not delete uploads', ref],
    ['[Account] Could not delete RevenueCat subscriber', ref],
  ]);
});
