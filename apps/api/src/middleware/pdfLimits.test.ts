import { Hono } from 'hono';
import { expect, it } from 'vitest';
import type { Variables } from '../types.js';
import { pdfCapacity, pdfRateLimit } from './pdfLimits.js';

const app = new Hono<{ Variables: Variables }>();
app.onError((_, c) => c.text('failed', 500));
app.use('*', async (c, next) => {
  c.set('user', { id: c.req.header('x-user')!, email: null });
  await next();
}, pdfRateLimit, pdfCapacity);
const request = (user: string, path = '/a') => app.request(path, { headers: { 'x-user': user } });
app.get('/a', c => c.text('a'));
app.get('/b', c => c.text('b'));
app.get('/fail', () => { throw new Error('render failed'); });

it('shares slots across endpoints, returns busy attempts and releases capacity', async () => {
  let release!: () => void;
  let ready!: () => void;
  let count = 0;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  const started = new Promise<void>(resolve => { ready = resolve; });
  app.get('/hold', async c => {
    if (++count === 3) ready();
    await blocked;
    return c.text('done');
  });
  const active = ['one', 'two', 'three'].map(user => request(user, '/hold'));
  await started;
  try {
    const busy = await request('four');
    expect(busy.status).toBe(503);
    expect(busy.headers.get('Retry-After')).toBe('5');
  } finally {
    release();
    await Promise.all(active);
  }
  for (let i = 0; i < 30; i++) expect((await request('four', i % 2 ? '/a' : '/b')).status).toBe(200);
  expect((await request('four')).status).toBe(429);
  expect((await request('one')).status).toBe(200);
});

it('allows only one render per user and frees the slot after errors', async () => {
  let release!: () => void;
  let ready!: () => void;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  const started = new Promise<void>(resolve => { ready = resolve; });
  const isolated = new Hono<{ Variables: Variables }>();
  isolated.get('/', async (c, next) => {
    c.set('user', { id: 'single', email: null });
    await next();
  }, pdfCapacity, async c => {
    ready();
    await blocked;
    return c.text('done');
  });
  const active = isolated.request('/');
  await started;
  try {
    expect((await request('single')).status).toBe(503);
    expect((await request('other')).status).toBe(200);
  } finally {
    release();
    await active;
  }
  expect((await request('single', '/fail')).status).toBe(500);
  expect((await request('single')).status).toBe(200);
});
