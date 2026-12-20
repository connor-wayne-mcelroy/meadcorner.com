import { Hono } from 'hono';
import { db } from '../../drizzleClient.js';
import { meadBatches, nutrientAdditions, ingredients, units, ingredientCategories } from '../../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';
import type { Variables } from '../../types.js';
import { zValidator } from '@hono/zod-validator';
import { createNutrientAdditionSchema, updateNutrientAdditionSchema } from '../../schemas/nutrientAdditions.js';
import { userCanUseIngredient, userOwnsNutrientAddition } from '../../utils/ownership.js';

// An edit form resends the addition's ingredient even when only the amount changed, so only
// a change of ingredient is checked.
async function mayKeepOrUseIngredient(additionId: number, ingredientId: number, userId: string): Promise<boolean> {
  const [row] = await db.select({ ingredientId: nutrientAdditions.ingredientId })
    .from(nutrientAdditions)
    .where(eq(nutrientAdditions.id, additionId))
    .limit(1);
  return row?.ingredientId === ingredientId || userCanUseIngredient(ingredientId, userId);
}

const nutrientRouter = new Hono<{ Variables: Variables }>()
  .get('/:batchId/nutrient-additions', async (c) => {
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

    const additions = await db
      .select({
        id: nutrientAdditions.id,
        batchId: nutrientAdditions.batchId,
        ingredientId: nutrientAdditions.ingredientId,
        ingredientName: ingredients.name,
        categoryName: ingredientCategories.name,
        amount: nutrientAdditions.amount,
        unitId: nutrientAdditions.unitId,
        unitName: units.abbreviation,
        date: nutrientAdditions.date,
        note: nutrientAdditions.note,
        createdAt: nutrientAdditions.createdAt
      })
      .from(nutrientAdditions)
      .innerJoin(ingredients, eq(nutrientAdditions.ingredientId, ingredients.id))
      .innerJoin(units, eq(nutrientAdditions.unitId, units.id))
      .innerJoin(ingredientCategories, eq(ingredients.categoryId, ingredientCategories.id))
      .where(eq(nutrientAdditions.batchId, batchId))
      .orderBy(desc(nutrientAdditions.date));

    const additionsWithCompat = additions.map(a => ({
      ...a,
      date: a.date,
      addedAt: a.date,
    }));

    return c.json(additionsWithCompat);
  })
  .post('/:batchId/nutrient-additions', zValidator('json', createNutrientAdditionSchema), async (c) => {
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

    if (!(await userCanUseIngredient(validated.ingredientId, user.id))) {
      return c.json({ error: 'Ingredient not found' }, 404);
    }

    const newAddition = {
      batchId,
      userId: user.id,
      ingredientId: validated.ingredientId,
      unitId: validated.unitId,
      amount: validated.amount,
      date: new Date(validated.date!),
      note: validated.note,
      createdAt: new Date()
    };

    const [createdAddition] = await db.insert(nutrientAdditions)
      .values(newAddition)
      .returning();

    return c.json({
      ...createdAddition,
      date: createdAddition.date,
      addedAt: createdAddition.date,
    });
  })
  .put('/:batchId/nutrient-additions/:id', zValidator('json', updateNutrientAdditionSchema), async (c) => {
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

    const ownsAddition = await userOwnsNutrientAddition(id, user.id);
    if (!ownsAddition) {
      return c.json({ error: 'Nutrient addition not found or unauthorized' }, 404);
    }

    if (validated.ingredientId !== undefined && !(await mayKeepOrUseIngredient(id, validated.ingredientId, user.id))) {
      return c.json({ error: 'Ingredient not found' }, 404);
    }

    const updateData: Partial<typeof nutrientAdditions.$inferInsert> = {};
    if (validated.ingredientId !== undefined) {
      updateData.ingredientId = validated.ingredientId;
    }
    if (validated.amount !== undefined) {
      updateData.amount = validated.amount;
    }
    if (validated.unitId !== undefined) {
      updateData.unitId = validated.unitId;
    }
    if (validated.date !== undefined) {
      updateData.date = new Date(validated.date);
    }
    if (validated.note !== undefined) {
      updateData.note = validated.note;
    }

    const [updatedAddition] = await db.update(nutrientAdditions)
      .set(updateData)
      .where(and(eq(nutrientAdditions.id, id), eq(nutrientAdditions.batchId, batchId)))
      .returning();

    if (!updatedAddition) {
      return c.json({ error: 'Nutrient addition not found' }, 404);
    }

    const fullAddition = await db
      .select({
        id: nutrientAdditions.id,
        batchId: nutrientAdditions.batchId,
        ingredientId: nutrientAdditions.ingredientId,
        ingredientName: ingredients.name,
        categoryName: ingredientCategories.name,
        amount: nutrientAdditions.amount,
        unitId: nutrientAdditions.unitId,
        unitName: units.abbreviation,
        date: nutrientAdditions.date,
        note: nutrientAdditions.note,
        createdAt: nutrientAdditions.createdAt
      })
      .from(nutrientAdditions)
      .innerJoin(ingredients, eq(nutrientAdditions.ingredientId, ingredients.id))
      .innerJoin(units, eq(nutrientAdditions.unitId, units.id))
      .innerJoin(ingredientCategories, eq(ingredients.categoryId, ingredientCategories.id))
      .where(eq(nutrientAdditions.id, updatedAddition.id))
      .limit(1);

    return c.json({
      ...fullAddition[0],
      date: fullAddition[0].date,
      addedAt: fullAddition[0].date,
    });
  })
  .delete('/:batchId/nutrient-additions/:id', async (c) => {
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

    const ownsAddition = await userOwnsNutrientAddition(id, user.id);
    if (!ownsAddition) {
      return c.json({ error: 'Nutrient addition not found or unauthorized' }, 404);
    }

    const [deletedAddition] = await db.delete(nutrientAdditions)
      .where(and(eq(nutrientAdditions.id, id), eq(nutrientAdditions.batchId, batchId)))
      .returning();

    if (!deletedAddition) {
      return c.json({ error: 'Nutrient addition not found' }, 404);
    }

    return c.json({ message: 'Nutrient addition deleted successfully' });
  });

export default nutrientRouter;
