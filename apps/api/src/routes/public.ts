import { errorCategory } from '../middleware/errorHandler.js';
import { Hono } from 'hono';
import { getIpFromHeaders } from '../middleware/limiter.js';
import { db } from '../drizzleClient.js';
import { meadBatches, batchPhotos, batchLikes, batchComments, users } from '../db/schema.js';
import { eq, sql, desc, and, or, inArray, count, isNull } from 'drizzle-orm';
import { fetchBatchDetails } from '../utils/fetchBatchDetails.js';
import { getCookie, setCookie } from 'hono/cookie';
import { admin } from '../firebaseAdmin.js';
import { zValidator } from '@hono/zod-validator';
import { listCommentsQuerySchema } from '../schemas/comments.js';

const COMMENTS_PAGE_SIZE = 50;

async function decodeOptionalUid(c: { req: { header: (name: string) => string | undefined } }): Promise<string | null> {
  const authHeader = c.req.header('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  try {
    const token = authHeader.split('Bearer ')[1];
    const decoded = await admin.auth().verifyIdToken(token, true);
    return decoded?.uid ?? null;
  } catch {
    return null;
  }
}

type PublicOwner = {
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
} | null;

// Public-safe owner derived from a users row. Returns null when the owner
// hasn't opted in to a public profile or hasn't picked a username — never
// leaks email or any other identifier.
function toPublicOwner(row: {
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  isProfilePublic: boolean;
} | null | undefined): PublicOwner {
  if (!row) return null;
  if (!row.isProfilePublic) return null;
  if (!row.username) return null;
  return {
    username: row.username,
    displayName: row.displayName,
    avatarUrl: row.avatarUrl,
  };
}

// The unauthenticated wall's size cap (the signed-in community feed uses 200 too).
const WALL_LIMIT = 200;

// Addresses that have already counted as a view of a batch today. In memory, so per
// instance and reset on deploy: good enough to stop a curl loop inflating the count.
// Capped: past the cap the oldest entries go first (a Map keeps insertion order, and
// a key is re-inserted when it counts again), so a flood of addresses costs O(1) per
// view and bounded memory. Forgetting early only lets a view count again.
const VIEW_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_TRACKED_VIEWS = 50_000;
const recentViews = new Map<string, number>();
function firstViewToday(key: string, now = Date.now()): boolean {
  const seen = recentViews.get(key);
  if (seen !== undefined && now - seen < VIEW_WINDOW_MS) return false;
  recentViews.delete(key);
  recentViews.set(key, now);
  while (recentViews.size > MAX_TRACKED_VIEWS) {
    recentViews.delete(recentViews.keys().next().value!);
  }
  return true;
}

const publicRouter = new Hono()
  .get('/batches/:id', async (c) => {
    const id = parseInt(c.req.param('id'));
    if (isNaN(id)) {
      return c.json({ error: 'Invalid batch ID' }, 400);
    }

    const batch = await db.query.meadBatches.findFirst({
      where: eq(meadBatches.id, id),
    });

    if (!batch || !batch.isPublic) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const details = await fetchBatchDetails(id);

    const viewerUid = await decodeOptionalUid(c);
    let viewerHasLiked = false;
    if (viewerUid) {
      const liked = await db.query.batchLikes.findFirst({
        where: and(eq(batchLikes.batchId, id), eq(batchLikes.userId, viewerUid)),
      });
      viewerHasLiked = !!liked;
    }

    const ownerRow = await db
      .select({
        username: users.username,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        isProfilePublic: users.isProfilePublic,
      })
      .from(users)
      .where(eq(users.id, batch.userId))
      .limit(1)
      .then((rows) => rows[0] ?? null);

    const owner = toPublicOwner(ownerRow);

    return c.json({ ...details, viewerHasLiked, owner });
  })
  .get('/wall', async (c) => {
    try {
      const wallData = await db
        .select({
          batchId: meadBatches.id,
          batchName: meadBatches.name,
          batchDescription: meadBatches.description,
          latestPhotoUrl: batchPhotos.url,
          ownerUsername: users.username,
          ownerDisplayName: users.displayName,
          ownerAvatarUrl: users.avatarUrl,
          ownerIsProfilePublic: users.isProfilePublic,
        })
        .from(meadBatches)
        .leftJoin(
          batchPhotos,
          and(
            eq(batchPhotos.batchId, meadBatches.id),
            sql`${batchPhotos.id} = (
              SELECT bp2.id
              FROM batch_photos bp2
              WHERE bp2.batch_id = ${meadBatches.id}
              ORDER BY bp2.created_at DESC
              LIMIT 1
            )`
          )
        )
        .leftJoin(users, eq(users.id, meadBatches.userId))
        // Unauthenticated, so bounded: only batches with a photo (the wall shows
        // nothing else), newest upload first. By the server's created_at, never the
        // user-supplied photo date: a far-future date would pin a batch to the top,
        // and with a limit, enough of them would push everyone else off.
        .where(and(
          eq(meadBatches.isPublic, true),
          sql`exists (select 1 from batch_photos bp3 where bp3.batch_id = ${meadBatches.id})`
        ))
        .orderBy(desc(batchPhotos.createdAt))
        .limit(WALL_LIMIT);

      const itemsWithPhotos = wallData.filter(item => item.latestPhotoUrl);
      const batchIds = itemsWithPhotos.map(item => item.batchId);

      const likeCounts = batchIds.length > 0
        ? await db.select({ batchId: batchLikes.batchId, value: count() })
            .from(batchLikes)
            .where(inArray(batchLikes.batchId, batchIds))
            .groupBy(batchLikes.batchId)
        : [];
      const likeCountByBatchId = new Map<number, number>();
      for (const row of likeCounts) {
        likeCountByBatchId.set(row.batchId, row.value);
      }

      const viewerUid = await decodeOptionalUid(c);
      const viewerLikedSet = new Set<number>();
      if (viewerUid && batchIds.length > 0) {
        const viewerLikes = await db.select({ batchId: batchLikes.batchId })
          .from(batchLikes)
          .where(and(
            eq(batchLikes.userId, viewerUid),
            inArray(batchLikes.batchId, batchIds)
          ));
        for (const row of viewerLikes) viewerLikedSet.add(row.batchId);
      }

      const wallItems = itemsWithPhotos.map(item => ({
        batchId: item.batchId,
        name: item.batchName,
        description: item.batchDescription,
        photoUrl: item.latestPhotoUrl,
        likeCount: likeCountByBatchId.get(item.batchId) ?? 0,
        viewerHasLiked: viewerLikedSet.has(item.batchId),
        owner: toPublicOwner(
          item.ownerUsername === null && item.ownerIsProfilePublic === null
            ? null
            : {
                username: item.ownerUsername,
                displayName: item.ownerDisplayName,
                avatarUrl: item.ownerAvatarUrl,
                isProfilePublic: item.ownerIsProfilePublic ?? false,
              }
        ),
      }));

      return c.json({
        success: true,
        data: wallItems,
        count: wallItems.length
      });
    } catch (error) {
      console.error('Error fetching wall data:', errorCategory(error));
      return c.json({ error: 'Failed to fetch wall data' }, 500);
    }
  })
  .get('/profiles/:username', async (c) => {
    const usernameParam = c.req.param('username');

    // Format gate: any malformed username is just "not found" to a public viewer.
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(usernameParam)) {
      return c.json({ error: 'Profile not found' }, 404);
    }

    const profile = await db
      .select({
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        bio: users.bio,
        isProfilePublic: users.isProfilePublic,
        memberSince: users.lastLoginAt,
      })
      .from(users)
      .where(sql`lower(${users.username}) = lower(${usernameParam})`)
      .limit(1)
      .then((rows) => rows[0] ?? null);

    if (!profile || !profile.isProfilePublic || !profile.username) {
      return c.json({ error: 'Profile not found' }, 404);
    }

    const profileBatches = await db
      .select({
        batchId: meadBatches.id,
        name: meadBatches.name,
        description: meadBatches.description,
        startDate: meadBatches.startDate,
        showInCommunity: meadBatches.showInCommunity,
        publicViewCount: meadBatches.publicViewCount,
        publicImportCount: meadBatches.publicImportCount,
        latestPhotoUrl: batchPhotos.url,
      })
      .from(meadBatches)
      .leftJoin(
        batchPhotos,
        and(
          eq(batchPhotos.batchId, meadBatches.id),
          sql`${batchPhotos.id} = (
            SELECT bp2.id
            FROM batch_photos bp2
            WHERE bp2.batch_id = ${meadBatches.id}
            ORDER BY bp2.date DESC
            LIMIT 1
          )`
        )
      )
      .where(
        and(
          eq(meadBatches.userId, profile.id),
          or(eq(meadBatches.isPublic, true), eq(meadBatches.showInCommunity, true))
        )
      )
      .orderBy(desc(meadBatches.createdAt));

    const batchIds = profileBatches.map((b) => b.batchId);

    const likeCounts = batchIds.length > 0
      ? await db.select({ batchId: batchLikes.batchId, value: count() })
          .from(batchLikes)
          .where(inArray(batchLikes.batchId, batchIds))
          .groupBy(batchLikes.batchId)
      : [];
    const likeCountByBatchId = new Map<number, number>();
    for (const row of likeCounts) likeCountByBatchId.set(row.batchId, row.value);

    return c.json({
      profile: {
        username: profile.username,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
        bio: profile.bio,
        memberSince: profile.memberSince,
      },
      batches: profileBatches.map((b) => ({
        ...b,
        likeCount: likeCountByBatchId.get(b.batchId) ?? 0,
      })),
    });
  })
  .get(
    '/batches/:id/comments',
    zValidator('query', listCommentsQuerySchema),
    async (c) => {
      const batchId = Number(c.req.param('id'));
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
          authorUsername: users.username,
          authorDisplayName: users.displayName,
          authorAvatarUrl: users.avatarUrl,
          authorIsProfilePublic: users.isProfilePublic,
        })
        .from(batchComments)
        .leftJoin(users, eq(users.id, batchComments.userId))
        .where(and(...conditions))
        .orderBy(desc(batchComments.createdAt), desc(batchComments.id))
        .limit(COMMENTS_PAGE_SIZE + 1);

      const hasMore = rows.length > COMMENTS_PAGE_SIZE;
      const items = rows.slice(0, COMMENTS_PAGE_SIZE).map((row) => ({
        id: row.id,
        content: row.content,
        createdAt: row.createdAt,
        author: toPublicOwner(
          row.authorUsername === null && row.authorIsProfilePublic === null
            ? null
            : {
                username: row.authorUsername,
                displayName: row.authorDisplayName,
                avatarUrl: row.authorAvatarUrl,
                isProfilePublic: row.authorIsProfilePublic ?? false,
              }
        ),
        viewerCanDelete: false,
      }));
      const last = items[items.length - 1];
      const nextCursor =
        hasMore && last
          ? { before: last.createdAt.toISOString(), beforeId: last.id }
          : null;

      return c.json({ items, nextCursor });
    }
  )
  // Publicly increments view count with per-device 24h cookie guard. Optional
  // Bearer auth is honored to skip counting self-views.
  .post('/batches/:id/view', async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isFinite(id)) {
      return c.json({ error: 'Invalid batch ID' }, 400);
    }

    const batch = await db.query.meadBatches.findFirst({
      where: eq(meadBatches.id, id),
    });

    if (!batch || !batch.isPublic) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    try {
      const authHeader = c.req.header('Authorization');
      if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.split('Bearer ')[1];
        const decoded = await admin.auth().verifyIdToken(token, true);
        if (decoded?.uid === batch.userId) {
          return c.body(null, 204);
        }
      }
    } catch {
      // Ignore auth errors and continue as public view
    }

    const cookieName = `pv_${id}`;
    const existing = getCookie(c, cookieName);
    if (existing) {
      return c.body(null, 204);
    }
    // The cookie is the client's to drop, so also count each address once a day.
    if (!firstViewToday(`${getIpFromHeaders(c)}:${id}`)) {
      return c.body(null, 204);
    }

    // updatedAt is the owner's "last edited", so a view doesn't touch it.
    await db
      .update(meadBatches)
      .set({ publicViewCount: sql`${meadBatches.publicViewCount} + 1` })
      .where(eq(meadBatches.id, id));

    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    setCookie(c, cookieName, '1', {
      httpOnly: true,
      sameSite: 'Lax',
      secure: true,
      expires,
      path: '/',
    });

    return c.body(null, 204);
  });

export type PublicType = typeof publicRouter;
export default publicRouter;
