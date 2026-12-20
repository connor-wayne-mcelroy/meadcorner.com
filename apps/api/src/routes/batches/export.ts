import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import type { Variables } from '../../types.js';
import { exportLimiter } from '../../middleware/exportLimiter.js';
import { BatchNotFoundError, batchCsvChunks, findOwnBatch, isValidTimeZone } from '../../services/exports/batchCsv.js';
import { ExportsBusyError } from '../../services/exports/snapshot.js';
import { attachmentDisposition } from '../../utils/csv.js';
import { streamText } from '../../utils/streamText.js';

// tz is the caller's IANA zone, for the local_time column. Defaults to UTC.
const exportCsvQuerySchema = z.object({
  tz: z.string().max(64).refine(isValidTimeZone, 'Unknown time zone').optional(),
});

// Batch ids are Postgres integers. A larger id can't name a batch, and
// passing it to a query would fail with "out of range" (a 500).
const MAX_BATCH_ID = 2147483647;

const batchExportRouter = new Hono<{ Variables: Variables }>()
  .get(
    '/:id/export.csv',
    exportLimiter(30, 15 * 60 * 1000),
    zValidator('query', exportCsvQuerySchema),
    async (c) => {
      const user = c.get('user');
      const id = c.req.param('id');
      const batchId = /^\d{1,10}$/.test(id) ? Number(id) : NaN;
      if (!(batchId >= 1 && batchId <= MAX_BATCH_ID)) {
        return c.json({ error: 'Batch not found' }, 404);
      }

      const batch = await findOwnBatch(user.id, batchId);
      if (!batch) return c.json({ error: 'Batch not found' }, 404);

      const { tz } = c.req.valid('query');
      const date = new Date().toISOString().slice(0, 10);
      try {
        return await streamText(c, batchCsvChunks(user.id, batchId, tz ?? 'UTC', c.req.raw.signal), {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': attachmentDisposition(`${batch.name} journal ${date}.csv`),
          'Cache-Control': 'no-store',
        });
      } catch (err) {
        // Deleted between the check above and the export's snapshot.
        if (err instanceof BatchNotFoundError) return c.json({ error: 'Batch not found' }, 404);
        if (err instanceof ExportsBusyError) {
          return c.json({ error: 'Too many exports are running. Please try again in a minute.' }, 503, { 'Retry-After': '30' });
        }
        throw err;
      }
    },
  );

export default batchExportRouter;
