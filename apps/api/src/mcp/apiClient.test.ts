import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';


const { ok, ApiError } = await import('./apiClient.js');

const app = new Hono().post(
  '/',
  zValidator('json', z.object({ temperature: z.number().max(140, 'Temperature must be at most 140°F') })),
  (c) => c.json({ ok: true }),
);

describe('ok', () => {
  it('turns a zod validation failure into a readable message', async () => {
    const call = app.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ temperature: 200 }),
    });
    const err = await ok(call as never).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toBe('temperature: Temperature must be at most 140°F');
  });
});
