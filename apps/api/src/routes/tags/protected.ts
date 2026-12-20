import { errorCategory } from '../../middleware/errorHandler.js';
import { userLimiter } from '../../middleware/limiter.js';
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq, and, isNull } from 'drizzle-orm';
import { withAuth } from '../../middleware/withAuth.js';
import { db } from '../../drizzleClient.js';
import { tags, meadBatches } from '../../db/schema.js';
import {
  assignTagSchema,
  resetTagSchema,
  updateRecipientInfoSchema,
  getTagByTokenSchema,
  createTagSchema
} from '../../schemas/tags.js';
import { isValidToken, generateSecureToken } from '../../utils/tokens.js';
import type { Variables } from '../../types.js';

const protectedTagsRouter = new Hono<{ Variables: Variables }>()
  .use('*', withAuth, userLimiter)
  .post('/create', zValidator('json', createTagSchema), async (c) => {
    const user = c.get('user');
    const { batchId } = c.req.valid('json');

    try {
      if (batchId) {
        const batch = await db
          .select()
          .from(meadBatches)
          .where(and(eq(meadBatches.id, batchId), eq(meadBatches.userId, user.id)))
          .limit(1);

        if (batch.length === 0) {
          return c.json({ success: false as const, error: 'Batch not found' }, 404);
        }
      }

      const token = generateSecureToken();

      const [newTag] = await db
        .insert(tags)
        .values({
          userId: user.id,
          token,
          assignedBatchId: batchId || null,
          assignedAt: batchId ? new Date() : null
        })
        .returning();

      return c.json({ success: true as const, data: newTag }, 201);
    } catch (error) {
      console.error('Error creating tag:', errorCategory(error));
      return c.json({ success: false as const, error: 'Failed to create tag' }, 500);
    }
  })
  .post('/assign', zValidator('json', assignTagSchema), async (c) => {
    const user = c.get('user');
    const { token, batchId } = c.req.valid('json');

    if (!isValidToken(token)) {
      return c.json({ success: false as const, error: 'Invalid token format' }, 400);
    }

    try {
      const batch = await db
        .select()
        .from(meadBatches)
        .where(and(eq(meadBatches.id, batchId), eq(meadBatches.userId, user.id)))
        .limit(1);

      if (batch.length === 0) {
        return c.json({ success: false as const, error: 'Batch not found' }, 404);
      }

      const tag = await db
        .select()
        .from(tags)
        .where(and(eq(tags.token, token), eq(tags.userId, user.id)))
        .limit(1);

      if (tag.length === 0) {
        return c.json({ success: false as const, error: 'Tag not found' }, 404);
      }

      if (tag[0].assignedBatchId !== null) {
        return c.json({ success: false as const, error: 'Tag is already assigned' }, 400);
      }

      const [updatedTag] = await db
        .update(tags)
        .set({
          assignedBatchId: batchId,
          assignedAt: new Date()
        })
        .where(and(eq(tags.token, token), eq(tags.userId, user.id), isNull(tags.assignedBatchId)))
        .returning();

      if (!updatedTag) return c.json({ success: false as const, error: 'Tag already assigned' }, 409);

      return c.json({ success: true as const, data: updatedTag });
    } catch (error) {
      console.error('Error assigning tag:', errorCategory(error));
      return c.json({ success: false as const, error: 'Failed to assign tag' }, 500);
    }
  })
  .post('/reset', zValidator('json', resetTagSchema), async (c) => {
    const user = c.get('user');
    const { token } = c.req.valid('json');

    if (!isValidToken(token)) {
      return c.json({ success: false as const, error: 'Invalid token format' }, 400);
    }

    try {
      const tag = await db
        .select()
        .from(tags)
        .where(and(eq(tags.token, token), eq(tags.userId, user.id)))
        .limit(1);

      if (tag.length === 0) {
        return c.json({ success: false as const, error: 'Tag not found' }, 404);
      }

      const [updatedTag] = await db
        .update(tags)
        .set({
          assignedBatchId: null,
          assignedAt: null,
          recipientName: null,
          personalNote: null,
          reviewText: null,
          reviewCreatedAt: null
        })
        .where(and(eq(tags.token, token), eq(tags.userId, user.id)))
        .returning();

      return c.json({ success: true as const, data: updatedTag });
    } catch (error) {
      console.error('Error resetting tag:', errorCategory(error));
      return c.json({ success: false as const, error: 'Failed to reset tag' }, 500);
    }
  })
  .patch('/:token/recipient', zValidator('param', getTagByTokenSchema), zValidator('json', updateRecipientInfoSchema), async (c) => {
    const user = c.get('user');
    const { token } = c.req.valid('param');
    const { recipientName, personalNote } = c.req.valid('json');

    if (!isValidToken(token)) {
      return c.json({ success: false as const, error: 'Invalid token format' }, 400);
    }

    try {
      const tag = await db
        .select()
        .from(tags)
        .where(and(eq(tags.token, token), eq(tags.userId, user.id)))
        .limit(1);

      if (tag.length === 0) {
        return c.json({ success: false as const, error: 'Tag not found' }, 404);
      }

      const updateData: Partial<typeof tags.$inferInsert> = {};
      if (recipientName !== undefined) updateData.recipientName = recipientName;
      if (personalNote !== undefined) updateData.personalNote = personalNote;

      const [updatedTag] = await db
        .update(tags)
        .set(updateData)
        .where(and(eq(tags.token, token), eq(tags.userId, user.id)))
        .returning();

      return c.json({ success: true as const, data: updatedTag });
    } catch (error) {
      console.error('Error updating recipient info:', errorCategory(error));
      return c.json({ success: false as const, error: 'Failed to update recipient info' }, 500);
    }
  });

export type TagsProtectedType = typeof protectedTagsRouter;
export default protectedTagsRouter;
