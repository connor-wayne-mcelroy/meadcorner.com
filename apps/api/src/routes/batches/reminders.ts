import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import type { PgUpdateSetSource } from 'drizzle-orm/pg-core';
import { db } from '../../drizzleClient.js';
import { meadBatches, reminders } from '../../db/schema.js';
import type { Variables } from '../../types.js';
import { createReminderSchema, createRemindersSchema, updateReminderSchema } from '../../schemas/reminders.js';

// A non-numeric or out-of-range id matches nothing. Passing it on would make
// Postgres reject the query and the route answer 500 instead of 404.
const MAX_INT4 = 2_147_483_647;
function parseId(value: string): number | null {
  if (!/^\d{1,10}$/.test(value)) return null;
  const n = Number(value);
  return n <= MAX_INT4 ? n : null;
}

async function findOwnedBatch(batchId: number, userId: string) {
  return db.query.meadBatches.findFirst({
    columns: { id: true },
    where: and(eq(meadBatches.id, batchId), eq(meadBatches.userId, userId)),
  });
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Checks the caller owns the batch and locks its row for the rest of the
// transaction, so it can't be deleted before the transaction's inserts
// commit. FOR NO KEY UPDATE doesn't block reminder inserts elsewhere.
async function lockOwnedBatch(tx: Tx, batchId: number, userId: string): Promise<boolean> {
  const [batch] = await tx.select({ id: meadBatches.id })
    .from(meadBatches)
    .where(and(eq(meadBatches.id, batchId), eq(meadBatches.userId, userId)))
    .for('no key update');
  return batch !== undefined;
}

const remindersRouter = new Hono<{ Variables: Variables }>()
  // Open reminders first, soonest due first; then done ones.
  .get('/:batchId/reminders', async (c) => {
    const user = c.get('user');
    const batchId = parseId(c.req.param('batchId'));

    if (batchId === null || !(await findOwnedBatch(batchId, user.id))) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const rows = await db.select()
      .from(reminders)
      .where(eq(reminders.batchId, batchId))
      .orderBy(asc(reminders.isComplete), asc(reminders.remindDate), asc(reminders.id));

    return c.json(rows);
  })
  .post('/:batchId/reminders', zValidator('json', createReminderSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseId(c.req.param('batchId'));
    const validated = c.req.valid('json');

    if (batchId === null) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    // The ownership check locks the batch row until the insert commits, so a
    // batch deleted meanwhile answers 404 rather than failing the insert's
    // foreign key with a 500.
    const reminder = await db.transaction(async (tx) => {
      if (!(await lockOwnedBatch(tx, batchId, user.id))) return null;
      const [created] = await tx.insert(reminders)
        .values({
          batchId,
          message: validated.message,
          remindDate: new Date(validated.remindDate),
        })
        .returning();
      return created;
    });

    if (!reminder) {
      return c.json({ error: 'Batch not found' }, 404);
    }
    return c.json(reminder, 201);
  })
  // Saves a schedule of reminders, e.g. a nutrient calculator's doses, all or
  // nothing. A reminder with the same text and time as one already on the
  // batch isn't created again: the existing row is returned instead. So the
  // client can retry with the same payload, even while the first attempt is
  // still running, without duplicates. Rows come back in the order given.
  .post('/:batchId/reminders/bulk', zValidator('json', createRemindersSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseId(c.req.param('batchId'));
    const validated = c.req.valid('json');

    if (batchId === null) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const wanted = validated.reminders.map((r) => ({ message: r.message, remindDate: new Date(r.remindDate) }));
    const key = (r: { message: string; remindDate: Date }) => `${r.remindDate.getTime()}|${r.message}`;

    const rows = await db.transaction(async (tx) => {
      // Also makes two bulk saves for the same batch run one after the other,
      // so the second sees the first's rows.
      if (!(await lockOwnedBatch(tx, batchId, user.id))) return null;

      const existing = await tx.select()
        .from(reminders)
        .where(and(
          eq(reminders.batchId, batchId),
          inArray(reminders.remindDate, wanted.map((w) => w.remindDate)),
        ));
      const byKey = new Map(existing.map((r) => [key(r), r]));

      const missing = [...new Map(wanted.filter((w) => !byKey.has(key(w))).map((w) => [key(w), w])).values()];
      if (missing.length > 0) {
        const created = await tx.insert(reminders)
          .values(missing.map((w) => ({ batchId, ...w })))
          .returning();
        for (const r of created) byKey.set(key(r), r);
      }

      return wanted.map((w) => byKey.get(key(w))!);
    });

    if (!rows) {
      return c.json({ error: 'Batch not found' }, 404);
    }
    return c.json(rows, 201);
  })
  .put('/:batchId/reminders/:id', zValidator('json', updateReminderSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseId(c.req.param('batchId'));
    const id = parseId(c.req.param('id'));
    const validated = c.req.valid('json');

    if (batchId === null || !(await findOwnedBatch(batchId, user.id))) {
      return c.json({ error: 'Batch not found' }, 404);
    }
    if (id === null) {
      return c.json({ error: 'Reminder not found' }, 404);
    }

    const updateData: PgUpdateSetSource<typeof reminders> = { updatedAt: new Date() };
    if (validated.message !== undefined) {
      updateData.message = validated.message;
    }
    if (validated.remindDate !== undefined) {
      updateData.remindDate = new Date(validated.remindDate);
    }
    if (validated.isComplete !== undefined) {
      updateData.isComplete = validated.isComplete;
      // Decided from the row as the UPDATE sees it, not from an earlier read,
      // so concurrent "done" requests keep the first completion time.
      updateData.completedAt = validated.isComplete
        ? sql`CASE WHEN ${reminders.isComplete} THEN ${reminders.completedAt} ELSE now() END`
        : null;
    }

    const [updated] = await db.update(reminders)
      .set(updateData)
      .where(and(eq(reminders.id, id), eq(reminders.batchId, batchId)))
      .returning();

    if (!updated) {
      return c.json({ error: 'Reminder not found' }, 404);
    }

    return c.json(updated);
  })
  .delete('/:batchId/reminders/:id', async (c) => {
    const user = c.get('user');
    const batchId = parseId(c.req.param('batchId'));
    const id = parseId(c.req.param('id'));

    if (batchId === null || !(await findOwnedBatch(batchId, user.id))) {
      return c.json({ error: 'Batch not found' }, 404);
    }
    if (id === null) {
      return c.json({ error: 'Reminder not found' }, 404);
    }

    const [deleted] = await db.delete(reminders)
      .where(and(eq(reminders.id, id), eq(reminders.batchId, batchId)))
      .returning({ id: reminders.id });

    if (!deleted) {
      return c.json({ error: 'Reminder not found' }, 404);
    }

    return c.json({ message: 'Reminder deleted successfully' });
  });

export default remindersRouter;
