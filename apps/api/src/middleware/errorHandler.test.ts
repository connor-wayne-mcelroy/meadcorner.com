import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { afterEach, expect, it, vi } from 'vitest';
import { errorCategory, errorHandler } from './errorHandler.js';

afterEach(() => { vi.restoreAllMocks(); });

it('reports only a known operational code for a nested database error', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const db = Object.assign(new Error('private row'), { code: '23505', detail: 'private detail' });
  const app = new Hono().onError(errorHandler).get('/hooks/:token', () => {
    throw new Error('private SQL parameters', { cause: db });
  });
  const res = await app.request('/hooks/private-test-token');
  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({ error: 'Internal Server Error' });
  expect(log.mock.calls).toEqual([['[API] Unhandled error', '23505']]);
});

it('does not pass arbitrary codes or follow a cyclic cause indefinitely', () => {
  const error = Object.assign(new Error('private'), { code: 'private' });
  error.cause = error;
  expect(errorCategory(error)).toBe('unexpected');
  expect(errorCategory('private')).toBe('unexpected');
});

it('preserves admin refusals and explicit Hono client errors', async () => {
  const app = new Hono().onError(errorHandler)
    .get('/admin', () => { throw new Error('Unauthorized: Admin access required'); })
    .get('/large', () => { throw new HTTPException(413); });
  expect((await app.request('/admin')).status).toBe(403);
  expect((await app.request('/large')).status).toBe(413);
});
