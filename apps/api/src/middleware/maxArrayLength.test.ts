import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { maxArrayLength } from './maxArrayLength.js';
import { printLabelsSchema, MAX_LABELS_PER_JOB } from '../schemas/batches.js';

const app = new Hono().post('/labels', maxArrayLength(MAX_LABELS_PER_JOB), zValidator('json', printLabelsSchema), (c) =>
  c.json({ ok: true, items: c.req.valid('json').length }),
);

const post = (body: unknown) =>
  app.request('/labels', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

describe('label job limits', () => {
  it('accepts a job of up to 100 labels', async () => {
    const res = await post([{ batchId: 1, count: 25 }, { batchId: 2, count: 25 }, { batchId: 3, count: 25 }, { batchId: 4, count: 25 }]);
    expect(res.status).toBe(200);
  });

  it('rejects more than 100 labels in total', async () => {
    const items = Array.from({ length: 5 }, (_, i) => ({ batchId: i + 1, count: 25 }));
    expect((await post(items)).status).toBe(400);
  });

  it('rejects an oversized array before validating its elements', async () => {
    const res = await post(Array.from({ length: 5000 }, () => 'not-an-object'));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: `At most ${MAX_LABELS_PER_JOB} items per request` });
  });

  it('leaves malformed JSON to the validator', async () => {
    const res = await app.request('/labels', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
    expect(res.status).toBe(400);
  });
});
