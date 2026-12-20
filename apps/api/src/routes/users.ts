import { logReference } from '../utils/logReference.js';
import { Hono } from 'hono';
import { db } from '../drizzleClient.js';
import { users } from '../db/schema.js';
import { eq, sql, and, ne } from 'drizzle-orm';
import { admin } from '../firebaseAdmin.js';
import { zValidator } from '@hono/zod-validator';
import { updateMeSchema } from '../schemas/me.js';
import { usernameAvailabilityQuerySchema } from '../schemas/profile.js';
import type { Variables } from '../types.js';
import accountExportRouter from './accountExport.js';
import { isOwnUploadUrl, uploadBucket } from '../utils/storageUrls.js';
import { isReservedUsername } from '../schemas/profile.js';
import { deleteRevenueCatSubscriber } from '../services/legacyCustomerCleanup.js';

function isUsernameUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: unknown }).code === '23505' &&
    'constraint_name' in err &&
    (err as { constraint_name?: unknown }).constraint_name === 'ux_users_username_lower'
  );
}

const usersRouter = new Hono<{ Variables: Variables }>()
  .route('/', accountExportRouter)
  .get('/me', async (c) => {
    const user = c.get('user');

    const userRecord = await db.query.users.findFirst({
      where: eq(users.id, user.id),
    });

    if (!userRecord) {
      return c.json({ error: 'User not found' }, 404);
    }

    return c.json(userRecord);
  })
  .get(
    '/me/username-available',
    zValidator('query', usernameAvailabilityQuerySchema),
    async (c) => {
      const user = c.get('user');
      const { username } = c.req.valid('query');
      if (isReservedUsername(username)) {
        const current = await db.query.users.findFirst({ columns: { username: true }, where: eq(users.id, user.id) });
        if (current?.username?.toLowerCase() !== username.toLowerCase()) return c.json({ available: false });
      }

      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(
          and(
            sql`lower(${users.username}) = lower(${username})`,
            ne(users.id, user.id)
          )
        )
        .limit(1);

      return c.json({ available: existing.length === 0 });
    }
  )
  .patch('/me', zValidator('json', updateMeSchema), async (c) => {
    const user = c.get('user');
    const validated = c.req.valid('json');

    // Only the caller's own uploads, like batch photos and labels: another project's
    // bucket would skip our Storage rules and let the owner watch who views the avatar.
    // The clients send the stored values back on every save, so check only changes:
    // older avatars and now-reserved names stay valid for whoever already has them.
    const current = await db.query.users.findFirst({
      columns: { username: true, avatarUrl: true },
      where: eq(users.id, user.id),
    });
    if (validated.avatarUrl && validated.avatarUrl !== current?.avatarUrl && !isOwnUploadUrl(validated.avatarUrl, user.id)) {
      return c.json({ error: 'avatarUrl must be one of your own uploads' }, 400);
    }
    if (
      validated.username &&
      isReservedUsername(validated.username) &&
      current?.username?.toLowerCase() !== validated.username.toLowerCase()
    ) {
      return c.json({ error: 'Username taken' }, 409);
    }

    try {
      const [updatedUser] = await db.update(users)
        .set(validated)
        .where(eq(users.id, user.id))
        .returning();

      if (!updatedUser) {
        return c.json({ error: 'User not found' }, 404);
      }

      return c.json(updatedUser);
    } catch (err) {
      if (isUsernameUniqueViolation(err)) {
        return c.json({ error: 'Username taken' }, 409);
      }
      throw err;
    }
  })
  .delete('/me', async (c) => {
    const user = c.get('user');

    // Database first: if it fails, the Firebase account still exists and the user can
    // sign in and try again. The other way round, a failure strands their data with no
    // way back in.
    await db.delete(users).where(eq(users.id, user.id));
    await admin.auth().deleteUser(user.id);
    // Again: a request that arrived while Firebase was deleting the account could have
    // recreated the row (withAuth creates one on first sight).
    await db.delete(users).where(eq(users.id, user.id));

    // Best effort from here: the account is gone either way, so log what's left over.
    const bucket = uploadBucket();
    if (bucket) {
      try {
        await admin.storage().bucket(bucket).deleteFiles({ prefix: `user_uploads/${user.id}/` });
      } catch {
        console.error('[Account] Could not delete uploads', logReference('cleanup', user.id));
      }
    }
    try {
      await deleteRevenueCatSubscriber(user.id);
    } catch {
      console.error('[Account] Could not delete RevenueCat subscriber', logReference('cleanup', user.id));
    }

    return c.json({ message: 'Account deleted.' });
  });

export type UsersType = typeof usersRouter;
export default usersRouter;
