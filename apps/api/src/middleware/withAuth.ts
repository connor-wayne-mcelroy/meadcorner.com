import type { MiddlewareHandler } from 'hono';
import { admin } from '../firebaseAdmin.js';
import { db } from '../drizzleClient.js';
import { users } from '../db/schema.js';
import { eq } from 'drizzle-orm';

import { inProcessUser } from '../mcp/inProcess.js';

const DEFAULT_PREFERRED_VOLUME_UNIT_KEY = 'gallons';

type UserRow = typeof users.$inferSelect;

/**
 * The users row for a verified Firebase user, created on first sight and with the email
 * kept in step with Firebase's. A new row takes the Firebase record's address; `email`
 * (verified, from the token or the record) keeps an existing row's address current.
 */
export async function findOrCreateUser(uid: string, email: string | undefined): Promise<UserRow> {
  let user = await db
    .select()
    .from(users)
    .where(eq(users.id, uid))
    .limit(1)
    .then(rows => rows[0]);

  if (!user) {
    // The address on the Firebase record, as when this lived inline in withAuth.
    const firebaseEmail = (await admin.auth().getUser(uid)).email ?? email;

    const defaultUnit = await db.query.units.findFirst({
      where: (u, { eq }) => eq(u.key, DEFAULT_PREFERRED_VOLUME_UNIT_KEY)
    });

    if (!defaultUnit) {
      throw new Error(`Default unit "${DEFAULT_PREFERRED_VOLUME_UNIT_KEY}" not found`);
    }

    // A new user's first page load sends several requests at once, and each
    // can reach this branch. Let the first insert win and the rest read its
    // row: a unique-key error here would surface as a 401 and send the
    // brand-new user back to sign-in.
    const [inserted] = await db
      .insert(users)
      .values({
        id: uid,
        email: firebaseEmail ?? '',
        preferredVolumeUnitId: defaultUnit.id
      })
      .onConflictDoNothing({ target: users.id })
      .returning();

    user = inserted ?? await db
      .select()
      .from(users)
      .where(eq(users.id, uid))
      .limit(1)
      .then(rows => rows[0]);

    if (!user) {
      throw new Error(`Could not provision user ${uid}`);
    }
  } else if (email && user.email !== email) {
    // Email changed in Firebase (e.g. self-serve email change) — sync our copy,
    // which notification emails are sent to. The caller passes a verified email.
    [user] = await db
      .update(users)
      .set({ email })
      .where(eq(users.id, uid))
      .returning();
  }

  return user;
}

export const withAuth: MiddlewareHandler = async (c, next) => {
  // A request the MCP door makes in-process, as a user it has already verified
  // (see ../mcp/inProcess.ts). Requests from the network never carry one.
  const handedOver = inProcessUser(c);
  if (handedOver) {
    c.set('user', handedOver);
    return next();
  }

  const authHeader = c.req.header('Authorization');

  if (!authHeader?.startsWith('Bearer ')) {
    console.warn('[Auth] Missing or malformed Authorization header');
    return c.json({ error: 'Missing or invalid auth token' }, 401);
  }

  const token = authHeader.split('Bearer ')[1];

  try {
    const decoded = await admin.auth().verifyIdToken(token, true);

    if (!decoded.email_verified) {
      console.warn('[Auth] Email not verified');
      return c.json({ error: 'Email not verified' }, 403);
    }

    const user = await findOrCreateUser(decoded.uid, decoded.email);

    c.set('user', user);
    await next();
  } catch (err: any) {
    console.error('[Auth] Token verification failed');

    // Handle specific token revocation error
    if (err?.errorInfo?.code === 'auth/id-token-revoked') {
      console.warn('[Auth] Token revoked for user');
      return c.json({ error: 'Token has been revoked' }, 401);
    }

    return c.json({ error: 'Invalid token' }, 401);
  }
};
