import { Hono } from 'hono';
import type { Variables } from '../types.js';
import { exportLimiter } from '../middleware/exportLimiter.js';
import { accountExportChunks } from '../services/exports/accountExport.js';
import { ExportsBusyError } from '../services/exports/snapshot.js';
import { attachmentDisposition } from '../utils/csv.js';
import { streamText } from '../utils/streamText.js';

// GET /api/users/me/export.json — the signed-in user's full-account backup.
// Mounted in users.ts beside the other /me routes.
const accountExportRouter = new Hono<{ Variables: Variables }>()
  .get('/me/export.json', exportLimiter(10, 60 * 60 * 1000), async (c) => {
    const user = c.get('user');
    const exportedAt = new Date();
    // The first chunk is built after every query but the hydrometer readings
    // has run, so most failures still become a 500 instead of a truncated
    // download.
    try {
      return await streamText(c, accountExportChunks(user.id, exportedAt, c.req.raw.signal), {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': attachmentDisposition(`meadcorner-export-${exportedAt.toISOString().slice(0, 10)}.json`),
        'Cache-Control': 'no-store',
      });
    } catch (err) {
      if (err instanceof ExportsBusyError) {
        return c.json({ error: 'Too many exports are running. Please try again in a minute.' }, 503, { 'Retry-After': '30' });
      }
      throw err;
    }
  });

export default accountExportRouter;
