import { Hono } from 'hono';
import { db } from '../../drizzleClient.js';
import { meadBatches, phReadings } from '../../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';
import type { Variables } from '../../types.js';
import { zValidator } from '@hono/zod-validator';
import { createPhReadingSchema, updatePhReadingSchema } from '../../schemas/phReadings.js';

const phRouter = new Hono<{ Variables: Variables }>()
  .get('/:batchId/ph-readings', async (c) => {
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

    const readings = await db.select()
      .from(phReadings)
      .where(eq(phReadings.batchId, batchId))
      .orderBy(desc(phReadings.date));

    const readingsWithCompat = readings.map(r => ({
      ...r,
      date: r.date,
      readingDate: r.date,
    }));

    return c.json(readingsWithCompat);
  })
  .post('/:batchId/ph-readings', zValidator('json', createPhReadingSchema), async (c) => {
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

    const [reading] = await db.insert(phReadings)
      .values({
        batchId,
        date: new Date(validated.date!),
        phValue: validated.phValue,
        notes: validated.notes,
        createdAt: new Date()
      })
      .returning();

    return c.json({
      ...reading,
      date: reading.date,
      readingDate: reading.date,
    }, 201);
  })
  .put('/:batchId/ph-readings/:id', zValidator('json', updatePhReadingSchema), async (c) => {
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

    const updateData: Partial<typeof phReadings.$inferInsert> = {};
    if (validated.phValue !== undefined) {
      updateData.phValue = validated.phValue;
    }
    if (validated.date !== undefined) {
      updateData.date = new Date(validated.date);
    }
    if (validated.notes !== undefined) {
      updateData.notes = validated.notes;
    }

    const [updatedReading] = await db.update(phReadings)
      .set(updateData)
      .where(and(
        eq(phReadings.id, id),
        eq(phReadings.batchId, batchId)
      ))
      .returning();

    if (!updatedReading) {
      return c.json({ error: 'pH reading not found' }, 404);
    }

    return c.json({
      ...updatedReading,
      date: updatedReading.date,
      readingDate: updatedReading.date,
    });
  })
  .delete('/:batchId/ph-readings/:id', async (c) => {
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

    const [deletedReading] = await db.delete(phReadings)
      .where(and(
        eq(phReadings.id, id),
        eq(phReadings.batchId, batchId)
      ))
      .returning();

    if (!deletedReading) {
      return c.json({ error: 'pH reading not found' }, 404);
    }

    return c.json({ message: 'pH reading deleted successfully' });
  });

export default phRouter;
