import { Hono } from 'hono';
import { db } from '../../drizzleClient.js';
import { meadBatches, notes } from '../../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';
import type { Variables } from '../../types.js';
import { zValidator } from '@hono/zod-validator';
import { createNoteSchema, updateNoteSchema } from '../../schemas/notes.js';

const notesRouter = new Hono<{ Variables: Variables }>()
  .get('/:batchId/notes', async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));

    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const batchNotes = await db.select()
      .from(notes)
      .where(eq(notes.batchId, batchId))
      .orderBy(desc(notes.date));

    return c.json(batchNotes);
  })
  .post('/:batchId/notes', zValidator('json', createNoteSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const validated = c.req.valid('json');

    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const [note] = await db.insert(notes)
      .values({
        batchId,
        userId: user.id,
        title: validated.title,
        content: validated.content,
        date: new Date(validated.date),
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();

    return c.json(note, 201);
  })
  .put('/:batchId/notes/:id', zValidator('json', updateNoteSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const id = parseInt(c.req.param('id'));
    const validated = c.req.valid('json');

    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const existingNote = await db.select()
      .from(notes)
      .where(and(
        eq(notes.id, id),
        eq(notes.batchId, batchId)
      ))
      .limit(1);

    if (existingNote.length === 0) {
      return c.json({ error: 'Note not found' }, 404);
    }

    const updateData: Partial<typeof notes.$inferInsert> = {};
    if (validated.title !== undefined) {
      updateData.title = validated.title;
    }
    if (validated.content !== undefined) {
      updateData.content = validated.content;
    }
    if (validated.date !== undefined) {
      updateData.date = new Date(validated.date);
    }
    updateData.updatedAt = new Date();

    const [updatedNote] = await db.update(notes)
      .set(updateData)
      .where(and(
        eq(notes.id, id),
        eq(notes.batchId, batchId)
      ))
      .returning();

    if (!updatedNote) {
      return c.json({ error: 'Note not found' }, 404);
    }

    return c.json(updatedNote);
  })
  .delete('/:batchId/notes/:id', async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const id = parseInt(c.req.param('id'));

    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const [deletedNote] = await db.delete(notes)
      .where(and(
        eq(notes.id, id),
        eq(notes.batchId, batchId)
      ))
      .returning();

    if (!deletedNote) {
      return c.json({ error: 'Note not found' }, 404);
    }

    return c.json({ message: 'Note deleted successfully' });
  });

export default notesRouter;
