import { Hono, type Context } from 'hono';
import { zValidator } from '@hono/zod-validator';
import type { Variables } from '../types.js';
import {
  attachHydrometerSchema,
  detachHydrometerQuerySchema,
  attachPreviewQuerySchema,
  calibrateAttachmentSchema,
  renameHydrometerSchema,
} from '../schemas/hydrometers.js';
import { HydrometerError } from '../services/hydrometers/common.js';
import {
  archiveHydrometer,
  attachHydrometer,
  calibrateAttachment,
  detachHydrometer,
  previewBackfill,
  restoreHydrometer,
} from '../services/hydrometers/attachments.js';
import { getHydrometerDetail, listHydrometers, renameHydrometer } from '../services/hydrometers/queries.js';
import { getHydrometerSetup, rotateIngestToken } from '../services/hydrometers/setup.js';

// The public origin senders should post to. PUBLIC_API_ORIGIN wins when set;
// otherwise prefer the deployment domain over forwarded headers.
function publicOrigin(c: Context): string {
  const configured = process.env.PUBLIC_API_ORIGIN;
  if (configured) return configured.replace(/\/+$/, '');
  const domain = process.env.RAILWAY_PUBLIC_DOMAIN?.trim();
  if (domain) return new URL(`https://${domain}`).origin;
  const url = new URL(c.req.url);
  if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return url.origin;
  throw new Error('Configure PUBLIC_API_ORIGIN for hydrometer setup');
}

function errorResponse(c: Context, err: unknown) {
  if (err instanceof HydrometerError) {
    return c.json({ error: err.message }, err.status);
  }
  throw err;
}

const hydrometersRouter = new Hono<{ Variables: Variables }>()
  .get('/', async (c) => {
    const user = c.get('user');
    return c.json(await listHydrometers(user.id));
  })
  // Only endpoint that returns token material. Creates the account's token on
  // first use; showing it again never rotates it.
  .get('/setup', async (c) => {
    const user = c.get('user');
    return c.json(await getHydrometerSetup(user.id, publicOrigin(c)));
  })
  .post('/ingest-token/rotate', async (c) => {
    const user = c.get('user');
    return c.json(await rotateIngestToken(user.id, publicOrigin(c)));
  })
  .post('/attachments/:attachmentId{[0-9]+}/calibrate', zValidator('json', calibrateAttachmentSchema), async (c) => {
    const user = c.get('user');
    const attachmentId = parseInt(c.req.param('attachmentId'));
    const { referenceGravity, at } = c.req.valid('json');
    try {
      return c.json(await calibrateAttachment({ userId: user.id, attachmentId, referenceGravity, at: new Date(at) }));
    } catch (err) {
      return errorResponse(c, err);
    }
  })
  .get('/:id{[0-9]+}', async (c) => {
    const user = c.get('user');
    const detail = await getHydrometerDetail(user.id, parseInt(c.req.param('id')));
    if (!detail) return c.json({ error: 'Hydrometer not found' }, 404);
    return c.json(detail);
  })
  .patch('/:id{[0-9]+}', zValidator('json', renameHydrometerSchema), async (c) => {
    const user = c.get('user');
    const detail = await renameHydrometer(user.id, parseInt(c.req.param('id')), c.req.valid('json').name);
    if (!detail) return c.json({ error: 'Hydrometer not found' }, 404);
    return c.json(detail);
  })
  .post('/:id{[0-9]+}/archive', async (c) => {
    const user = c.get('user');
    try {
      return c.json(await archiveHydrometer(user.id, parseInt(c.req.param('id'))));
    } catch (err) {
      return errorResponse(c, err);
    }
  })
  .post('/:id{[0-9]+}/restore', async (c) => {
    const user = c.get('user');
    try {
      return c.json(await restoreHydrometer(user.id, parseInt(c.req.param('id'))));
    } catch (err) {
      return errorResponse(c, err);
    }
  })
  .get('/:id{[0-9]+}/attach-preview', zValidator('query', attachPreviewQuerySchema), async (c) => {
    const user = c.get('user');
    const { backfillFrom } = c.req.valid('query');
    try {
      return c.json(await previewBackfill(user.id, parseInt(c.req.param('id')), new Date(backfillFrom)));
    } catch (err) {
      return errorResponse(c, err);
    }
  })
  .post('/:id{[0-9]+}/attach', zValidator('json', attachHydrometerSchema), async (c) => {
    const user = c.get('user');
    const { batchId, backfillFrom } = c.req.valid('json');
    try {
      const result = await attachHydrometer({
        userId: user.id,
        hydrometerId: parseInt(c.req.param('id')),
        batchId,
        backfillFrom: backfillFrom ? new Date(backfillFrom) : undefined,
      });
      return c.json(result);
    } catch (err) {
      return errorResponse(c, err);
    }
  })
  .post('/:id{[0-9]+}/detach', zValidator('query', detachHydrometerQuerySchema), async (c) => {
    const user = c.get('user');
    const { attachmentId } = c.req.valid('query');
    try {
      return c.json(await detachHydrometer(user.id, parseInt(c.req.param('id')), attachmentId));
    } catch (err) {
      return errorResponse(c, err);
    }
  });

export type HydrometersType = typeof hydrometersRouter;
export default hydrometersRouter;
