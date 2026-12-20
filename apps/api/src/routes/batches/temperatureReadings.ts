import { Hono } from 'hono';
import { db } from '../../drizzleClient.js';
import { meadBatches, temperatureReadings } from '../../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';
import type { Variables } from '../../types.js';
import { zValidator } from '@hono/zod-validator';
import { createTemperatureReadingSchema, updateTemperatureReadingSchema } from '../../schemas/temperatureReadings.js';

const temperatureRouter = new Hono<{ Variables: Variables }>()
  .get('/:batchId/temperature-readings', async (c) => {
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
      .from(temperatureReadings)
      .where(eq(temperatureReadings.batchId, batchId))
      .orderBy(desc(temperatureReadings.date));

    return c.json(readings);
  })
  .post('/:batchId/temperature-readings', zValidator('json', createTemperatureReadingSchema), async (c) => {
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

    const [reading] = await db.insert(temperatureReadings)
      .values({
        batchId,
        date: validated.date ? new Date(validated.date) : new Date(),
        temperature: validated.temperature,
        unit: validated.unit,
        notes: validated.notes ?? null,
        createdAt: new Date()
      })
      .returning();

    return c.json(reading, 201);
  })
  .put('/:batchId/temperature-readings/:id', zValidator('json', updateTemperatureReadingSchema), async (c) => {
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

    const updateData: Partial<typeof temperatureReadings.$inferInsert> = { unit: validated.unit };
    if (validated.temperature !== undefined) updateData.temperature = validated.temperature;
    if (validated.date !== undefined) updateData.date = new Date(validated.date);
    if (validated.notes !== undefined) updateData.notes = validated.notes;

    const [updated] = await db.update(temperatureReadings)
      .set(updateData)
      .where(and(
        eq(temperatureReadings.id, id),
        eq(temperatureReadings.batchId, batchId)
      ))
      .returning();

    if (!updated) {
      return c.json({ error: 'Temperature reading not found' }, 404);
    }

    return c.json(updated);
  })
  .delete('/:batchId/temperature-readings/:id', async (c) => {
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

    const [deleted] = await db.delete(temperatureReadings)
      .where(and(
        eq(temperatureReadings.id, id),
        eq(temperatureReadings.batchId, batchId)
      ))
      .returning();

    if (!deleted) {
      return c.json({ error: 'Temperature reading not found' }, 404);
    }

    return c.json({ message: 'Temperature reading deleted successfully' });
  });

export default temperatureRouter;
