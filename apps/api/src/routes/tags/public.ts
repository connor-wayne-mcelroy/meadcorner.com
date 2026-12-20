import { errorCategory } from '../../middleware/errorHandler.js';
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '../../drizzleClient.js';
import { tags } from '../../db/schema.js';
import { getTagByTokenSchema, createReviewSchema } from '../../schemas/tags.js';
import { isValidToken } from '../../utils/tokens.js';
import { fetchBatchDetails } from '../../utils/fetchBatchDetails.js';
import type { Variables } from '../../types.js';

const publicTagsRouter = new Hono<{ Variables: Variables }>()
  .get('/:token', zValidator('param', getTagByTokenSchema), async (c) => {
    const { token } = c.req.valid('param');

    if (!isValidToken(token)) {
      return c.json({ success: false as const, error: 'Invalid token format' }, 400);
    }

    try {
      const tagData = await db
        .select({
          id: tags.id,
          token: tags.token,
          assignedBatchId: tags.assignedBatchId,
          tagSetId: tags.tagSetId,
          recipientName: tags.recipientName,
          personalNote: tags.personalNote,
          createdAt: tags.createdAt,
          assignedAt: tags.assignedAt,
          reviewText: tags.reviewText,
          reviewCreatedAt: tags.reviewCreatedAt
        })
        .from(tags)
        .where(eq(tags.token, token))
        .limit(1);

      if (tagData.length === 0) {
        return c.json({ success: false as const, error: 'Tag not found' }, 404);
      }

      const tag = tagData[0];

      if (!tag.assignedBatchId) {
        return c.json({
          success: true as const,
          data: {
            id: tag.id,
            token: tag.token,
            assigned: false,
            recipientName: tag.recipientName,
            personalNote: tag.personalNote,
            reviewText: tag.reviewText,
            reviewCreatedAt: tag.reviewCreatedAt,
            canSubmitReview: tag.reviewText === null
          }
        });
      }

      const batchDetails = await fetchBatchDetails(tag.assignedBatchId);

      return c.json({
        success: true as const,
        data: {
          tag: tag,
          batchDetails: batchDetails,
          recipientName: tag.recipientName,
          personalNote: tag.personalNote
        }
      });
    } catch (error) {
      console.error('Error fetching tag:', errorCategory(error));
      return c.json({ success: false as const, error: 'Failed to fetch tag' }, 500);
    }
  })
  .post('/:token/review', zValidator('param', getTagByTokenSchema), zValidator('json', createReviewSchema), async (c) => {
    const { token } = c.req.valid('param');
    const { reviewText } = c.req.valid('json');

    if (!isValidToken(token)) {
      return c.json({ success: false as const, error: 'Invalid token format' }, 400);
    }

    try {
      const tag = await db
        .select()
        .from(tags)
        .where(eq(tags.token, token))
        .limit(1);

      if (tag.length === 0) {
        return c.json({ success: false as const, error: 'Tag not found' }, 404);
      }

      if (tag[0].reviewText !== null) {
        return c.json({ success: false as const, error: 'Review already exists for this tag' }, 400);
      }

      // The public response never carries the owner's uid.
      const [updatedTag] = await db
        .update(tags)
        .set({ reviewText, reviewCreatedAt: new Date() })
        .where(and(eq(tags.token, token), isNull(tags.reviewText)))
        .returning({
          id: tags.id,
          token: tags.token,
          assignedBatchId: tags.assignedBatchId,
          tagSetId: tags.tagSetId,
          recipientName: tags.recipientName,
          personalNote: tags.personalNote,
          createdAt: tags.createdAt,
          assignedAt: tags.assignedAt,
          reviewText: tags.reviewText,
          reviewCreatedAt: tags.reviewCreatedAt,
        });

      if (!updatedTag) {
        return c.json({ success: false as const, error: 'Review already exists for this tag' }, 400);
      }
      return c.json({ success: true as const, data: updatedTag });
    } catch (error) {
      console.error('Error creating review:', errorCategory(error));
      return c.json({ success: false as const, error: 'Failed to create review' }, 500);
    }
  });

export type TagsPublicType = typeof publicTagsRouter;
export default publicTagsRouter;
