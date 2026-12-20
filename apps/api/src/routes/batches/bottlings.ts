import { Hono } from 'hono';
import { bottlings, units } from '../../db/schema.js';
import { and, eq } from 'drizzle-orm';
import type { Variables } from '../../types.js';
import { db } from '../../drizzleClient.js';
import { userOwnsBatch, userOwnsBottling } from '../../utils/ownership.js';
import { zValidator } from '@hono/zod-validator';
import { createBottlingSchema, updateBottlingSchema } from '../../schemas/bottlings.js';

const bottlingsRouter = new Hono<{ Variables: Variables }>()
  .get('/:batchId/bottlings', async (c) => {
    const batchId = parseInt(c.req.param('batchId'));
    const user = c.get('user');

    const ownsBatch = await userOwnsBatch(batchId, user.id);
    if (!ownsBatch) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    const bottlingsList = await db
      .select({
        id: bottlings.id,
        batchId: bottlings.batchId,
        date: bottlings.date,
        bottleCount: bottlings.bottleCount,
        bottleSize: bottlings.bottleSize,
        unitId: bottlings.unitId,
        unitAbbreviation: units.abbreviation,
        carbonationTypeId: bottlings.carbonationTypeId,
        notes: bottlings.notes,
        createdAt: bottlings.createdAt,
        updatedAt: bottlings.updatedAt
      })
      .from(bottlings)
      .leftJoin(units, eq(bottlings.unitId, units.id))
      .where(eq(bottlings.batchId, batchId))
      .orderBy(bottlings.date);

    return c.json(bottlingsList);
  })
  .post('/:batchId/bottlings', zValidator('json', createBottlingSchema), async (c) => {
    const batchId = parseInt(c.req.param('batchId'));
    const user = c.get('user');
    const validated = c.req.valid('json');

    const ownsBatch = await userOwnsBatch(batchId, user.id);
    if (!ownsBatch) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    const bottling = await db.insert(bottlings).values({
      batchId,
      date: new Date(validated.date),
      bottleCount: validated.bottleCount,
      bottleSize: validated.bottleSize,
      unitId: validated.unitId,
      carbonationTypeId: validated.carbonationTypeId,
      notes: validated.notes
    }).returning();

    return c.json(bottling[0]);
  })
  .put('/:batchId/bottlings/:id', zValidator('json', updateBottlingSchema), async (c) => {
    const batchId = parseInt(c.req.param('batchId'));
    const id = parseInt(c.req.param('id'));
    const user = c.get('user');
    const validated = c.req.valid('json');
    if (!Number.isInteger(batchId)) {
      return c.json({ error: 'Bottling not found' }, 404);
    }

    const owns = await userOwnsBottling(id, user.id);
    if (!owns) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    const updateData = {
      ...validated,
      date: validated.date ? new Date(validated.date) : undefined,
    };

    const bottling = await db
      .update(bottlings)
      .set(updateData)
      .where(and(eq(bottlings.id, id), eq(bottlings.batchId, batchId)))
      .returning();

    if (!bottling[0]) {
      return c.json({ error: 'Bottling not found' }, 404);
    }

    return c.json(bottling[0]);
  })
  .delete('/:batchId/bottlings/:id', async (c) => {
    const batchId = parseInt(c.req.param('batchId'));
    const id = parseInt(c.req.param('id'));
    const user = c.get('user');

    const owns = await userOwnsBottling(id, user.id);
    if (!owns) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    const [deleted] = await db.delete(bottlings)
      .where(and(eq(bottlings.id, id), eq(bottlings.batchId, batchId)))
      .returning({ id: bottlings.id });
    if (!deleted) {
      return c.json({ error: 'Bottling not found' }, 404);
    }

    return c.json({ success: true });
  });

export default bottlingsRouter;
