import { Hono } from 'hono';
import { db } from '../../drizzleClient.js';
import { batchComments, meadBatches, users } from '../../db/schema.js';
import { eq, and, desc, sql, isNull, gt, count, or } from 'drizzle-orm';
import { zValidator } from '@hono/zod-validator';
import { createCommentSchema, listCommentsQuerySchema } from '../../schemas/comments.js';
import { sendCommentNotification } from '../../services/email.js';
import type { Variables } from '../../types.js';

const ADMIN_UID = process.env.ADMIN_UID;
const PAGE_SIZE = 50;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const RATE_MAX = 10;
const NOTIFY_WINDOW = sql`now() - interval '24 hours'`;

type AuthorRow = {
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  isProfilePublic: boolean;
};

function toPublicAuthor(row: AuthorRow | null) {
  if (!row || !row.isProfilePublic || !row.username) return null;
  return {
    username: row.username,
    displayName: row.displayName,
    avatarUrl: row.avatarUrl,
  };
}

const commentsRouter = new Hono<{ Variables: Variables }>()
  .get(
    '/:batchId/comments',
    zValidator('query', listCommentsQuerySchema),
    async (c) => {
      const viewer = c.get('user');
      const batchId = Number(c.req.param('batchId'));
      if (!Number.isFinite(batchId)) {
        return c.json({ error: 'Invalid batch ID' }, 400);
      }
      const { before, beforeId } = c.req.valid('query');

      const batch = await db.query.meadBatches.findFirst({
        where: eq(meadBatches.id, batchId),
      });
      if (!batch || !batch.isPublic) {
        return c.json({ error: 'Batch not found' }, 404);
      }

      const conditions = [
        eq(batchComments.batchId, batchId),
        isNull(batchComments.deletedAt),
      ];
      if (before && beforeId) {
        // Tuple compare matching the (createdAt DESC, id DESC) order: include
        // rows strictly earlier OR same-timestamp with a smaller id.
        const beforeDate = new Date(before);
        conditions.push(
          or(
            sql`${batchComments.createdAt} < ${beforeDate}`,
            and(
              eq(batchComments.createdAt, beforeDate),
              sql`${batchComments.id} < ${beforeId}::uuid`
            )
          )!
        );
      }

      const rows = await db
        .select({
          id: batchComments.id,
          content: batchComments.content,
          createdAt: batchComments.createdAt,
          authorId: batchComments.userId,
          authorUsername: users.username,
          authorDisplayName: users.displayName,
          authorAvatarUrl: users.avatarUrl,
          authorIsProfilePublic: users.isProfilePublic,
        })
        .from(batchComments)
        .leftJoin(users, eq(users.id, batchComments.userId))
        .where(and(...conditions))
        .orderBy(desc(batchComments.createdAt), desc(batchComments.id))
        .limit(PAGE_SIZE + 1);

      const viewerIsBatchOwner = batch.userId === viewer.id;
      const viewerIsAdmin = viewer.id === ADMIN_UID;

      const hasMore = rows.length > PAGE_SIZE;
      const items = rows.slice(0, PAGE_SIZE).map((row) => ({
        id: row.id,
        content: row.content,
        createdAt: row.createdAt,
        author: toPublicAuthor(
          row.authorUsername === null && row.authorIsProfilePublic === null
            ? null
            : {
                username: row.authorUsername,
                displayName: row.authorDisplayName,
                avatarUrl: row.authorAvatarUrl,
                isProfilePublic: row.authorIsProfilePublic ?? false,
              }
        ),
        viewerCanDelete:
          row.authorId === viewer.id || viewerIsBatchOwner || viewerIsAdmin,
      }));
      const last = items[items.length - 1];
      const nextCursor =
        hasMore && last
          ? { before: last.createdAt.toISOString(), beforeId: last.id }
          : null;

      return c.json({ items, nextCursor });
    }
  )
  .post(
    '/:batchId/comments',
    zValidator('json', createCommentSchema),
    async (c) => {
      const user = c.get('user');
      const batchId = Number(c.req.param('batchId'));
      if (!Number.isFinite(batchId)) {
        return c.json({ error: 'Invalid batch ID' }, 400);
      }
      const { content } = c.req.valid('json');

      const batch = await db.query.meadBatches.findFirst({
        where: eq(meadBatches.id, batchId),
      });
      if (!batch || !batch.isPublic) {
        return c.json({ error: 'Batch not found' }, 404);
      }

      const author = await db.query.users.findFirst({
        where: eq(users.id, user.id),
      });
      if (!author) {
        return c.json({ error: 'User not found' }, 404);
      }
      if (!author.username) {
        return c.json({ error: 'username_required' }, 409);
      }

      const [{ value: recentCount }] = await db
        .select({ value: count() })
        .from(batchComments)
        .where(
          and(
            eq(batchComments.userId, user.id),
            gt(batchComments.createdAt, sql`now() - interval '1 hour'`)
          )
        );
      if (recentCount >= RATE_MAX) {
        return c.json(
          { error: 'rate_limited', retryAfterMs: RATE_WINDOW_MS },
          429
        );
      }

      const [inserted] = await db
        .insert(batchComments)
        .values({ batchId, userId: user.id, content })
        .returning();

      if (batch.userId !== user.id) {
        const owner = await db.query.users.findFirst({
          where: eq(users.id, batch.userId),
        });
        if (owner?.emailCommentsEnabled && owner.email) {
          const [{ value: recentFromSameAuthor }] = await db
            .select({ value: count() })
            .from(batchComments)
            .where(
              and(
                eq(batchComments.batchId, batchId),
                eq(batchComments.userId, user.id),
                gt(batchComments.createdAt, NOTIFY_WINDOW)
              )
            );
          // 1 means this insert is the only recent one — first comment in the
          // 24h window from this commenter on this batch. Mirrors the like
          // notification dedup pattern in likes.ts.
          if (recentFromSameAuthor === 1) {
            await sendCommentNotification({
              to: owner.email,
              recipeName: batch.name,
              recipeId: batch.id,
              // The handle, not the free-text display name: a display name like
              // "Batch Journal Support" would read as us in the subject line.
              commenterLabel: author.username ? `@${author.username}` : 'Someone',
              commentExcerpt: content,
            });
          }
        }
      }

      return c.json(
        {
          id: inserted.id,
          content: inserted.content,
          createdAt: inserted.createdAt,
          author: toPublicAuthor({
            username: author.username,
            displayName: author.displayName,
            avatarUrl: author.avatarUrl,
            isProfilePublic: author.isProfilePublic,
          }),
          viewerCanDelete: true,
        },
        201
      );
    }
  )
  .delete('/:batchId/comments/:commentId', async (c) => {
    const user = c.get('user');
    const batchId = Number(c.req.param('batchId'));
    const commentId = c.req.param('commentId');
    if (!Number.isFinite(batchId)) {
      return c.json({ error: 'Invalid batch ID' }, 400);
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(commentId)) {
      return c.json({ error: 'Comment not found' }, 404);
    }

    const comment = await db.query.batchComments.findFirst({
      where: and(
        eq(batchComments.id, commentId),
        eq(batchComments.batchId, batchId),
        isNull(batchComments.deletedAt)
      ),
    });
    if (!comment) {
      return c.json({ error: 'Comment not found' }, 404);
    }

    const batch = await db.query.meadBatches.findFirst({
      where: eq(meadBatches.id, batchId),
    });
    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const canDelete =
      comment.userId === user.id ||
      batch.userId === user.id ||
      user.id === ADMIN_UID;
    if (!canDelete) {
      return c.json({ error: 'Forbidden' }, 403);
    }

    await db
      .update(batchComments)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(batchComments.id, commentId));

    return c.body(null, 204);
  });

export default commentsRouter;
