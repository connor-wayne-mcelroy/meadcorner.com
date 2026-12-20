import { Hono } from 'hono';
import { db } from '../../drizzleClient.js';
import { meadBatches, stepFeeds } from '../../db/schema.js';
import { eq, and, asc } from 'drizzle-orm';
import type { Variables } from '../../types.js';
import { zValidator } from '@hono/zod-validator';
import { createStepFeedSchema, updateStepFeedSchema } from '../../schemas/stepFeeds.js';
import { userOwnsStepFeed } from '../../utils/ownership.js';

const stepFeedsRouter = new Hono<{ Variables: Variables }>()
  .get('/:batchId/step-feeds', async (c) => {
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

    const rows = await db
      .select()
      .from(stepFeeds)
      .where(eq(stepFeeds.batchId, batchId))
      .orderBy(asc(stepFeeds.date));

    return c.json(rows);
  })
  .post('/:batchId/step-feeds', zValidator('json', createStepFeedSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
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

    const [created] = await db.insert(stepFeeds).values({
      batchId,
      userId: user.id,
      date: new Date(validated.date),
      preFeedingSg: validated.preFeedingSg,
      postFeedingSg: validated.postFeedingSg,
      volumeChange: validated.volumeChange ?? null,
      volumeChangeUnitId: validated.volumeChangeUnitId ?? null,
      ingredientsNote: validated.ingredientsNote ?? null,
      notes: validated.notes ?? null,
    }).returning();

    return c.json(created);
  })
  .put('/:batchId/step-feeds/:id', zValidator('json', updateStepFeedSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const id = parseInt(c.req.param('id'));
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

    const owns = await userOwnsStepFeed(id, user.id);
    if (!owns) {
      return c.json({ error: 'Step feed not found or unauthorized' }, 404);
    }

    const updateData: Partial<typeof stepFeeds.$inferInsert> = { updatedAt: new Date() };
    if (validated.date !== undefined) updateData.date = new Date(validated.date);
    if (validated.preFeedingSg !== undefined) updateData.preFeedingSg = validated.preFeedingSg;
    if (validated.postFeedingSg !== undefined) updateData.postFeedingSg = validated.postFeedingSg;
    if (validated.volumeChange !== undefined) updateData.volumeChange = validated.volumeChange;
    if (validated.volumeChangeUnitId !== undefined) updateData.volumeChangeUnitId = validated.volumeChangeUnitId;
    if (validated.ingredientsNote !== undefined) updateData.ingredientsNote = validated.ingredientsNote;
    if (validated.notes !== undefined) updateData.notes = validated.notes;

    const [updated] = await db.update(stepFeeds)
      .set(updateData)
      .where(and(eq(stepFeeds.id, id), eq(stepFeeds.batchId, batchId)))
      .returning();

    if (!updated) {
      return c.json({ error: 'Step feed not found' }, 404);
    }

    return c.json(updated);
  })
  .delete('/:batchId/step-feeds/:id', async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const id = parseInt(c.req.param('id'));

    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const owns = await userOwnsStepFeed(id, user.id);
    if (!owns) {
      return c.json({ error: 'Step feed not found or unauthorized' }, 404);
    }

    const [deleted] = await db.delete(stepFeeds)
      .where(and(eq(stepFeeds.id, id), eq(stepFeeds.batchId, batchId)))
      .returning();

    if (!deleted) {
      return c.json({ error: 'Step feed not found' }, 404);
    }

    return c.json({ message: 'Step feed deleted successfully' });
  });

export default stepFeedsRouter;
