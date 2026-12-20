import { Hono } from 'hono';
import { db } from '../../drizzleClient.js';
import { meadBatches, tastingNotes } from '../../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';
import type { Variables } from '../../types.js';
import { zValidator } from '@hono/zod-validator';
import { createTastingNoteSchema, updateTastingNoteSchema } from '../../schemas/tastingNotes.js';

// Only the batch's owner may read or change its tasting notes, and only their own:
// before PR #46 anyone could add a note to any batch. Notes planted that way stay
// inert, out of the owner's lists (and their AI app's context) and out of the
// planter's control. Every reader filters the same way (fetchBatchDetails, exports).
async function ownsBatch(batchId: number, userId: string) {
  if (!Number.isInteger(batchId)) return false;
  const batch = await db.query.meadBatches.findFirst({
    columns: { id: true },
    where: and(eq(meadBatches.id, batchId), eq(meadBatches.userId, userId)),
  });
  return !!batch;
}

const tastingNotesRouter = new Hono<{ Variables: Variables }>()
  .get('/:batchId/tasting-notes', async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));

    if (!(await ownsBatch(batchId, user.id))) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const notes = await db.select()
      .from(tastingNotes)
      .where(and(eq(tastingNotes.batchId, batchId), eq(tastingNotes.userId, user.id)))
      .orderBy(desc(tastingNotes.date));

    return c.json(notes);
  })
  .post('/:batchId/tasting-notes', zValidator('json', createTastingNoteSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const validated = c.req.valid('json');

    // Tasting notes appear on the batch's public page and QR tag page, so only
    // the batch's owner may add them.
    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const [note] = await db.insert(tastingNotes)
      .values({
        batchId,
        userId: user.id,
        date: new Date(validated.date),
        rating: validated.rating,
        notes: validated.notes,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();

    return c.json(note, 201);
  })
  .put('/:batchId/tasting-notes/:id', zValidator('json', updateTastingNoteSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const id = parseInt(c.req.param('id'));
    const validated = c.req.valid('json');

    const updateData: Partial<typeof tastingNotes.$inferInsert> = {};
    if (validated.date !== undefined) {
      updateData.date = new Date(validated.date);
    }
    if (validated.rating !== undefined) {
      updateData.rating = validated.rating;
    }
    if (validated.notes !== undefined) {
      updateData.notes = validated.notes;
    }
    updateData.updatedAt = new Date();

    if (!(await ownsBatch(batchId, user.id))) {
      return c.json({ error: 'Tasting note not found' }, 404);
    }

    const [updatedNote] = await db.update(tastingNotes)
      .set(updateData)
      .where(and(
        eq(tastingNotes.id, id),
        eq(tastingNotes.batchId, batchId),
        eq(tastingNotes.userId, user.id)
      ))
      .returning();

    if (!updatedNote) {
      return c.json({ error: 'Tasting note not found' }, 404);
    }

    return c.json(updatedNote);
  })
  .delete('/:batchId/tasting-notes/:id', async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const id = parseInt(c.req.param('id'));

    if (!(await ownsBatch(batchId, user.id))) {
      return c.json({ error: 'Tasting note not found' }, 404);
    }

    const [deletedNote] = await db.delete(tastingNotes)
      .where(and(
        eq(tastingNotes.id, id),
        eq(tastingNotes.batchId, batchId),
        eq(tastingNotes.userId, user.id)
      ))
      .returning();

    if (!deletedNote) {
      return c.json({ error: 'Tasting note not found' }, 404);
    }

    return c.json({ message: 'Tasting note deleted successfully' });
  });

export default tastingNotesRouter;
