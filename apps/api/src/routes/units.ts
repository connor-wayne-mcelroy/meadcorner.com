import { Hono, type Context } from 'hono';
import { db } from '../drizzleClient.js';
import { units } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import type { Variables } from '../types.js';
import { zValidator } from '@hono/zod-validator';
import { createUnitSchema, updateUnitSchema } from '../schemas/units.js';

const ADMIN_UID = process.env.ADMIN_UID;

const checkAdminAccess = (userId: string | null) => {
  if (!userId || userId !== ADMIN_UID) {
    throw new Error('Unauthorized: Admin access required');
  }
};

// Units are non-sensitive reference data. app.ts also serves this handler on
// GET /api/units ahead of withAuth, so the public calculators can load units
// before sign-in. Mutations below stay behind auth and the admin check.
export async function listUnits(c: Context) {
  const allUnits = await db.select().from(units).orderBy(units.name);
  return c.json(allUnits);
}

const unitsRouter = new Hono<{ Variables: Variables }>()
  .get('/', listUnits)
  .post('/', zValidator('json', createUnitSchema), async (c) => {
    const user = c.get('user');
    checkAdminAccess(user.id);

    const validated = c.req.valid('json');

    const [newUnit] = await db.insert(units).values({
      name: validated.name,
      abbreviation: validated.abbreviation,
    }).returning();

    return c.json(newUnit, 201);
  })
  .put('/:id', zValidator('json', updateUnitSchema), async (c) => {
    const user = c.get('user');
    checkAdminAccess(user.id);

    const id = parseInt(c.req.param('id'));

    if (isNaN(id)) {
      return c.json({ error: 'Invalid unit ID' }, 400);
    }

    const validated = c.req.valid('json');

    const updateData: Partial<typeof units.$inferInsert> = {};
    if (validated.name !== undefined) {
      updateData.name = validated.name;
    }
    if (validated.abbreviation !== undefined) {
      updateData.abbreviation = validated.abbreviation;
    }
    updateData.updatedAt = new Date();

    const [updatedUnit] = await db.update(units)
      .set(updateData)
      .where(eq(units.id, id))
      .returning();

    if (!updatedUnit) {
      return c.json({ error: 'Unit not found' }, 404);
    }

    return c.json(updatedUnit);
  })
  .delete('/:id', async (c) => {
    const user = c.get('user');
    checkAdminAccess(user.id);

    const id = parseInt(c.req.param('id'));

    if (isNaN(id)) {
      return c.json({ error: 'Invalid unit ID' }, 400);
    }

    const [deletedUnit] = await db.delete(units)
      .where(eq(units.id, id))
      .returning();

    if (!deletedUnit) {
      return c.json({ error: 'Unit not found' }, 404);
    }

    return c.json({ message: 'Unit deleted successfully' });
  });

export type UnitsType = typeof unitsRouter;
export default unitsRouter;