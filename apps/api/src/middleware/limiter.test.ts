import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { perUserLimiter } from './limiter.js';

function appFor(limit: number) {
  return new Hono()
    .use('*', async (c, next) => {
      c.set('user' as never, { id: c.req.header('X-Test-User') } as never);
      await next();
    })
    .use('*', perUserLimiter(limit, 60_000))
    .get('/', (c) => c.text('ok'));
}

describe('perUserLimiter', () => {
  it('limits each user across addresses, separately from other users', async () => {
    const app = appFor(2);
    const get = (user: string, ip: string) =>
      app.request('/', { headers: { 'X-Test-User': user, 'X-Forwarded-For': ip } });
    expect((await get('a', '1.1.1.1')).status).toBe(200);
    expect((await get('a', '2.2.2.2')).status).toBe(200);
    expect((await get('a', '3.3.3.3')).status).toBe(429);
    expect((await get('b', '3.3.3.3')).status).toBe(200);
  });
});
