import { Hono } from 'hono';
import { db } from '../../drizzleClient.js';
import { fermentationReadings, meadBatches } from '../../db/schema.js';
import { eq, and } from 'drizzle-orm';
import type { Variables } from '../../types.js';
import { userOwnsBatch } from '../../utils/ownership.js';
import { zValidator } from '@hono/zod-validator';
import { createReadingSchema, updateReadingSchema } from '../../schemas/readings.js';

const readingsRouter = new Hono<{ Variables: Variables }>()
  .get('/:batchId/readings', async (c) => {
    const batchId = parseInt(c.req.param('batchId'));
    const user = c.get('user');

    const ownsBatch = await userOwnsBatch(batchId, user.id);
    if (!ownsBatch) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    const readings = await db.select()
      .from(fermentationReadings)
      .where(eq(fermentationReadings.batchId, batchId))
      .orderBy(fermentationReadings.date);

    const readingsWithCompat = readings.map(r => ({
      ...r,
      date: r.date,
      readingDate: r.date,
    }));

    return c.json(readingsWithCompat);
  })
  .post('/:batchId/readings', zValidator('json', createReadingSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const validated = c.req.valid('json');
    const completeBatch = validated.completeBatch === true && validated.isFinal === true;

    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    if (validated.isFinal) {
      // One final reading per batch (ux_one_final_reading): say which, instead of a 500.
      const existingFinal = await db.query.fermentationReadings.findFirst({
        where: and(eq(fermentationReadings.batchId, batchId), eq(fermentationReadings.isFinal, true)),
      });
      if (existingFinal) {
        return c.json({
          error: `This batch already has a final reading (id ${existingFinal.id}, SG ${Number(existingFinal.specificGravity).toFixed(3)} on ${existingFinal.date.toISOString().slice(0, 10)}). Only one reading can be final: unmark that one first, or log this one as a regular reading.`,
        }, 409);
      }
    }

    let newReading: typeof fermentationReadings.$inferSelect;
    try {
      newReading = await db.transaction(async (tx) => {
        // Serialized with a reopen on the same batch (batches PUT locks the row too).
        if (completeBatch) {
          await tx.select({ id: meadBatches.id }).from(meadBatches).where(eq(meadBatches.id, batchId)).for('update');
        }
        const [reading] = await tx.insert(fermentationReadings).values({
          batchId: batchId,
          specificGravity: validated.specificGravity,
          date: validated.date ? new Date(validated.date) : undefined,
          notes: validated.notes,
          isFinal: validated.isFinal
        }).returning();
        if (!completeBatch) return reading;
        // A batch already complete keeps its own completion: this reading didn't set it, so
        // deleting the reading later leaves it alone (see the delete route).
        const completed = await tx.update(meadBatches)
          .set({ fermentationCompleted: true, fermentationCompletedAt: reading.date, updatedAt: new Date() })
          .where(and(eq(meadBatches.id, batchId), eq(meadBatches.fermentationCompleted, false)))
          .returning({ id: meadBatches.id });
        if (completed.length === 0) return reading;
        const [marked] = await tx.update(fermentationReadings)
          .set({ completedBatch: true })
          .where(eq(fermentationReadings.id, reading.id))
          .returning();
        return marked;
      });
    } catch (error) {
      // Two final readings racing past the check above: the unique index stops the second.
      if (isUniqueViolation(error, 'ux_one_final_reading')) {
        return c.json({
          error: 'This batch already has a final reading. Only one reading can be final: unmark that one first, or log this one as a regular reading.',
        }, 409);
      }
      throw error;
    }

    return c.json({
      ...newReading,
      date: newReading.date,
      readingDate: newReading.date,
    }, 201);
  })
  .put('/:batchId/readings/:readingId', zValidator('json', updateReadingSchema), async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const readingId = parseInt(c.req.param('readingId'));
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

    const updateData: Partial<typeof fermentationReadings.$inferInsert> = {};
    if (validated.specificGravity !== undefined) {
      updateData.specificGravity = validated.specificGravity;
    }
    if (validated.date !== undefined) {
      updateData.date = new Date(validated.date);
    }
    if (validated.notes !== undefined) {
      updateData.notes = validated.notes || null;
    }
    if (validated.isFinal !== undefined) {
      updateData.isFinal = validated.isFinal;
      // No longer final, so no longer the reading that completed the batch: deleting it
      // later mustn't reopen a completion a later final reading now stands for.
      if (!validated.isFinal) updateData.completedBatch = false;
    }

    let updatedReading: typeof fermentationReadings.$inferSelect | undefined;
    try {
      updatedReading = await db.transaction(async (tx) => {
        const [before] = await tx.select({ date: fermentationReadings.date })
          .from(fermentationReadings)
          .where(and(eq(fermentationReadings.id, readingId), eq(fermentationReadings.batchId, batchId)));
        const [updated] = await tx.update(fermentationReadings)
          .set(updateData)
          .where(and(
            eq(fermentationReadings.id, readingId),
            eq(fermentationReadings.batchId, batchId)
          ))
          .returning();
        // The reading that completed the batch carries the completion date with it, so
        // deleting it later still finds (and undoes) that completion.
        if (before && updated?.completedBatch && updated.date.getTime() !== before.date.getTime()) {
          await tx.update(meadBatches)
            .set({ fermentationCompletedAt: updated.date, updatedAt: new Date() })
            .where(and(
              eq(meadBatches.id, batchId),
              eq(meadBatches.fermentationCompleted, true),
              eq(meadBatches.fermentationCompletedAt, before.date)
            ));
        }
        return updated;
      });
    } catch (error) {
      if (isUniqueViolation(error, 'ux_one_final_reading')) {
        return c.json({
          error: 'This batch already has a final reading. Only one reading can be final: unmark that one first.',
        }, 409);
      }
      throw error;
    }

    if (!updatedReading) {
      return c.json({ error: 'Fermentation reading not found' }, 404);
    }

    return c.json({
      ...updatedReading,
      date: updatedReading.date,
      readingDate: updatedReading.date,
    });
  })
  .delete('/:batchId/readings/:readingId', async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));
    const readingId = parseInt(c.req.param('readingId'));

    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    const deletedReading = await db.transaction(async (tx) => {
      const [deleted] = await tx.delete(fermentationReadings)
        .where(and(
          eq(fermentationReadings.id, readingId),
          eq(fermentationReadings.batchId, batchId)
        ))
        .returning();
      // Deleting the final reading that completed the batch undoes that completion; a batch
      // completed some other way stays complete. The predicate re-checks the completion in
      // the same statement, so a completion edited since then is left alone.
      if (deleted?.completedBatch) {
        await tx.update(meadBatches)
          .set({ fermentationCompleted: false, fermentationCompletedAt: null, updatedAt: new Date() })
          .where(and(
            eq(meadBatches.id, batchId),
            eq(meadBatches.fermentationCompleted, true),
            eq(meadBatches.fermentationCompletedAt, deleted.date)
          ));
      }
      return deleted;
    });

    if (!deletedReading) {
      return c.json({ error: 'Fermentation reading not found' }, 404);
    }

    return c.json({ message: 'Fermentation reading deleted successfully' });
  });

function isUniqueViolation(error: unknown, constraint: string): boolean {
  // Drizzle wraps the driver's error; the Postgres fields are on it or on its cause.
  for (let e: unknown = error; e && typeof e === 'object'; e = (e as { cause?: unknown }).cause) {
    const { code, constraint: name } = e as { code?: unknown; constraint?: unknown };
    if (code === '23505' && name === constraint) return true;
    if ((e as { cause?: unknown }).cause === e) break;
  }
  return false;
}

export default readingsRouter;
