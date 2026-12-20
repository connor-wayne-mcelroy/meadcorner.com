import { Hono } from 'hono';
import { db } from '../../drizzleClient.js';
import { meadBatches, batchLikes, users } from '../../db/schema.js';
import { eq, and, sql, count, isNull, or, lt } from 'drizzle-orm';
import type { Variables } from '../../types.js';
import { sendLikeNotification } from '../../services/email.js';

const batchLikesRouter = new Hono<{ Variables: Variables }>()
  .post('/:batchId/like', async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    if (isNaN(batchId)) return c.json({ error: 'Invalid batch ID' }, 400);

    const batch = await db.query.meadBatches.findFirst({
      where: eq(meadBatches.id, batchId),
    });
    if (!batch || !batch.isPublic) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const inserted = await db.insert(batchLikes)
      .values({ batchId, userId: user.id })
      .onConflictDoNothing()
      .returning();

    if (inserted.length > 0 && batch.userId !== user.id) {
      const owner = await db.query.users.findFirst({ where: eq(users.id, batch.userId) });
      if (owner?.emailLikesEnabled && owner.email) {
        // At most one like email per batch per 24 hours. Claimed atomically on the batch
        // row: counting like rows doesn't work, since unliking deletes them.
        const claimed = await db.update(meadBatches)
          .set({ likeNotifiedAt: sql`now()` })
          .where(and(
            eq(meadBatches.id, batchId),
            or(
              isNull(meadBatches.likeNotifiedAt),
              lt(meadBatches.likeNotifiedAt, sql`now() - interval '24 hours'`)
            )
          ))
          .returning({ id: meadBatches.id });
        if (claimed.length > 0) {
          await sendLikeNotification({
            to: owner.email,
            recipeName: batch.name,
            recipeId: batch.id,
          });
        }
      }
    }

    const [{ value: likeCount }] = await db.select({ value: count() })
      .from(batchLikes)
      .where(eq(batchLikes.batchId, batchId));

    return c.json({ likeCount, viewerHasLiked: true });
  })
  .delete('/:batchId/like', async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    if (isNaN(batchId)) return c.json({ error: 'Invalid batch ID' }, 400);

    await db.delete(batchLikes)
      .where(and(eq(batchLikes.batchId, batchId), eq(batchLikes.userId, user.id)));

    const [{ value: likeCount }] = await db.select({ value: count() })
      .from(batchLikes)
      .where(eq(batchLikes.batchId, batchId));

    return c.json({ likeCount, viewerHasLiked: false });
  });

export default batchLikesRouter;
