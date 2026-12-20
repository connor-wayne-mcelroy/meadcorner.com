import { Hono } from 'hono';
import { db } from '../../drizzleClient.js';
import { batchPhotos, meadBatches } from '../../db/schema.js';
import { eq, and } from 'drizzle-orm';
import type { Variables } from '../../types.js';
import { zValidator } from '@hono/zod-validator';
import { createPhotoSchema, updatePhotoSchema } from '../../schemas/batchPhotos.js';
import { isOwnUploadUrl } from '../../utils/storageUrls.js';

const photosRouter = new Hono<{ Variables: Variables }>()
  .post('/:batchId/photos', zValidator('json', createPhotoSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const validated = c.req.valid('json');

    if (!isOwnUploadUrl(validated.url, user.id)) {
      return c.json({ error: 'Photo URL must point to one of your own uploads' }, 400);
    }

    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const [photo] = await db.insert(batchPhotos).values({
      batchId,
      userId: user.id,
      url: validated.url,
      caption: validated.caption,
      date: validated.date ? new Date(validated.date) : undefined,
    }).returning();

    return c.json(photo);
  })
  .get('/:batchId/photos', async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));

    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const photos = await db.select()
      .from(batchPhotos)
      .where(eq(batchPhotos.batchId, batchId))
      .orderBy(batchPhotos.date);

    return c.json(photos);
  })
  .delete('/:batchId/photos/:photoId', async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const photoId = parseInt(c.req.param('photoId'));

    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const [photo] = await db.delete(batchPhotos)
      .where(and(
        eq(batchPhotos.id, photoId),
        eq(batchPhotos.batchId, batchId)
      ))
      .returning();

    if (!photo) {
      return c.json({ error: 'Photo not found' }, 404);
    }

    return c.json({ success: true });
  })
  .patch('/:batchId/photos/:photoId', zValidator('json', updatePhotoSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const photoId = parseInt(c.req.param('photoId'));
    const validated = c.req.valid('json');

    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const updateData: Partial<typeof batchPhotos.$inferInsert> = {};
    if (validated.caption !== undefined) {
      updateData.caption = validated.caption;
    }
    if (validated.date !== undefined) {
      updateData.date = new Date(validated.date);
    }

    const [photo] = await db.update(batchPhotos)
      .set(updateData)
      .where(and(
        eq(batchPhotos.id, photoId),
        eq(batchPhotos.batchId, batchId)
      ))
      .returning();

    if (!photo) {
      return c.json({ error: 'Photo not found' }, 404);
    }

    return c.json(photo);
  });

export default photosRouter;
