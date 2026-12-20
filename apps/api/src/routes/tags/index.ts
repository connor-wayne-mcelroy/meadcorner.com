import { errorCategory } from '../../middleware/errorHandler.js';
import { pdfCapacity, pdfRateLimit } from '../../middleware/pdfLimits.js';
import { userLimiter } from '../../middleware/limiter.js';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { Hono } from 'hono';
import { eq, desc } from 'drizzle-orm';
import { withAuth } from '../../middleware/withAuth.js';
import { db } from '../../drizzleClient.js';
import { tags, tagSets, meadBatches } from '../../db/schema.js';
import { getTagsQuerySchema } from '../../schemas/tags.js';
import { generateTagsPDF } from '../../utils/pdfGenerator.js';
import publicTagsRouter from './public.js';
import protectedTagsRouter from './protected.js';
import type { Variables } from '../../types.js';

const MAX_PDF_TAGS = 200; // Ten sheets of twenty.

// Specific routes must come before the parameterized sub-routers (which
// include /:token on the public child and /:token/recipient on the protected
// child). Chain order matches the original statement-order registration.
const tagsRouter = new Hono<{ Variables: Variables }>()
  .get('/sets', withAuth, userLimiter, async (c) => {
    const user = c.get('user');

    try {
      const userTagSets = await db
        .select({
          id: tagSets.id,
          userId: tagSets.userId,
          createdAt: tagSets.createdAt,
        })
        .from(tagSets)
        .where(eq(tagSets.userId, user.id))
        .orderBy(desc(tagSets.createdAt));

      return c.json(userTagSets);
    } catch (error) {
      console.error('Error fetching tag sets:', errorCategory(error));
      return c.json({ success: false as const, error: 'Failed to fetch tag sets' }, 500);
    }
  })
  .get('/', withAuth, userLimiter, zValidator('query', getTagsQuerySchema), async (c) => {
    const user = c.get('user');

    try {
      const userTags = await db
        .select({
          id: tags.id,
          userId: tags.userId,
          token: tags.token,
          assignedBatchId: tags.assignedBatchId,
          tagSetId: tags.tagSetId,
          createdAt: tags.createdAt,
          assignedAt: tags.assignedAt,
          batch: {
            id: meadBatches.id,
            name: meadBatches.name,
            description: meadBatches.description,
            gallons: meadBatches.gallons,
            startDate: meadBatches.startDate,
            isPublic: meadBatches.isPublic,
            fermentationCompleted: meadBatches.fermentationCompleted
          },
          reviewText: tags.reviewText,
          reviewCreatedAt: tags.reviewCreatedAt,
          recipientName: tags.recipientName,
          personalNote: tags.personalNote
        })
        .from(tags)
        .leftJoin(meadBatches, eq(tags.assignedBatchId, meadBatches.id))
        .where(eq(tags.userId, user.id))
        .orderBy(desc(tags.createdAt));

      return c.json(userTags);
    } catch (error) {
      console.error('Error fetching tags:', errorCategory(error));
      return c.json({ success: false as const, error: 'Failed to fetch tags' }, 500);
    }
  })
  .get('/pdf', withAuth, userLimiter, pdfRateLimit, zValidator('query', z.object({
    part: z.string().regex(/^[1-9][0-9]{0,4}$/).optional(),
  })), pdfCapacity, async (c) => {
    const { part } = c.req.valid('query');
    const user = c.get('user');
    // QR links contain bearer tokens. Only the configured frontend may receive them.

    try {
      const userTags = await db
        .select({
          id: tags.id,
          token: tags.token,
          assignedBatchId: tags.assignedBatchId,
          createdAt: tags.createdAt,
          batchName: meadBatches.name
        })
        .from(tags)
        .leftJoin(meadBatches, eq(tags.assignedBatchId, meadBatches.id))
        .where(eq(tags.userId, user.id))
        .orderBy(desc(tags.createdAt), desc(tags.id))
        .limit(part ? MAX_PDF_TAGS : MAX_PDF_TAGS + 1)
        .offset((Number(part ?? 1) - 1) * MAX_PDF_TAGS);

      if (userTags.length > MAX_PDF_TAGS) {
        return c.json({ error: 'A PDF can contain at most 200 tags.' }, 422);
      }
      if (userTags.length === 0) {
        return c.json({ success: false as const, error: 'No tags found' }, 404);
      }

      const pdfBuffer = await generateTagsPDF(userTags);

      c.header('Cache-Control', 'private, no-store');
      c.header('Content-Type', 'application/pdf');
      c.header('Content-Disposition', 'attachment; filename="bottle-tags.pdf"');
      return c.body(new Uint8Array(pdfBuffer));

    } catch (error) {
      console.error('Error generating PDF:', errorCategory(error));
      return c.json({ success: false as const, error: 'Failed to generate PDF' }, 500);
    }
  })
  .route('/', publicTagsRouter)
  .route('/', protectedTagsRouter);

export type TagsType = typeof tagsRouter;
export default tagsRouter;
