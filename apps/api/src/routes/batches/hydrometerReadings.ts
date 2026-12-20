import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import type { Variables } from '../../types.js';
import { hydrometerReadingsQuerySchema } from '../../schemas/hydrometers.js';
import {
  DEFAULT_MAX_POINTS,
  getBatchHydrometerJournal,
  getBatchHydrometerReadings,
} from '../../services/hydrometers/queries.js';

const MAX_INT = 2147483647;

// The whole parameter must be a positive integer that fits the integer id column.
export function parseBatchId(raw: string): number | null {
  if (!/^[1-9]\d{0,9}$/.test(raw)) return null;
  const id = Number(raw);
  return id <= MAX_INT ? id : null;
}

const hydrometerReadingsRouter = new Hono<{ Variables: Variables }>()
  .get('/:batchId/hydrometer-readings', zValidator('query', hydrometerReadingsQuerySchema), async (c) => {
    const user = c.get('user');
    const batchId = parseBatchId(c.req.param('batchId'));
    if (batchId === null) return c.json({ error: 'Batch not found' }, 404);

    const { maxPoints } = c.req.valid('query');
    const data = await getBatchHydrometerReadings(user.id, batchId, maxPoints ?? DEFAULT_MAX_POINTS);
    if (!data) return c.json({ error: 'Batch not found' }, 404);
    return c.json(data);
  })
  // Attach, detach and backfill history for the Journal, without the series.
  .get('/:batchId/hydrometer-journal', async (c) => {
    const user = c.get('user');
    const batchId = parseBatchId(c.req.param('batchId'));
    if (batchId === null) return c.json({ error: 'Batch not found' }, 404);

    const data = await getBatchHydrometerJournal(user.id, batchId);
    if (!data) return c.json({ error: 'Batch not found' }, 404);
    return c.json(data);
  });

export default hydrometerReadingsRouter;
