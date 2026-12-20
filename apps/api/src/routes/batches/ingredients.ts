import { Hono } from 'hono';
import { db } from '../../drizzleClient.js';
import { meadBatches, batchIngredients, ingredients, units, ingredientCategories } from '../../db/schema.js';
import { eq, and } from 'drizzle-orm';
import { type InferInsertModel } from 'drizzle-orm';
import type { Variables } from '../../types.js';
import { zValidator } from '@hono/zod-validator';
import { createBatchIngredientSchema, updateBatchIngredientSchema } from '../../schemas/batchIngredients.js';
import { userCanUseIngredient, userOwnsBatchIngredient } from '../../utils/ownership.js';

type NewBatchIngredientInsert = InferInsertModel<typeof batchIngredients>;

// An edit form resends the row's ingredient even when only the amount changed. A row can
// point at someone else's custom ingredient (imported from their public batch), so only a
// change of ingredient is checked.
async function mayKeepOrUseIngredient(batchIngredientId: number, ingredientId: number, userId: string): Promise<boolean> {
  const [row] = await db.select({ ingredientId: batchIngredients.ingredientId })
    .from(batchIngredients)
    .where(eq(batchIngredients.id, batchIngredientId))
    .limit(1);
  return row?.ingredientId === ingredientId || userCanUseIngredient(ingredientId, userId);
}

const batchIngredientsRouter = new Hono<{ Variables: Variables }>()
  .get('/:batchId/ingredients', async (c) => {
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

    const batchIngredientsList = await db
      .select({
        id: batchIngredients.id,
        batchId: batchIngredients.batchId,
        ingredientId: batchIngredients.ingredientId,
        ingredientName: ingredients.name,
        amount: batchIngredients.amount,
        unitId: batchIngredients.unitId,
        unitName: units.abbreviation,
        notes: batchIngredients.notes,
        categoryName: ingredientCategories.name
      })
      .from(batchIngredients)
      .innerJoin(ingredients, eq(batchIngredients.ingredientId, ingredients.id))
      .innerJoin(units, eq(batchIngredients.unitId, units.id))
      .innerJoin(ingredientCategories, eq(ingredients.categoryId, ingredientCategories.id))
      .where(eq(batchIngredients.batchId, batchId));

    return c.json(batchIngredientsList);
  })
  .post('/:batchId/ingredients', zValidator('json', createBatchIngredientSchema), async (c) => {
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

    const newBatchIngredient: NewBatchIngredientInsert = {
      batchId,
      ingredientId: validated.ingredientId,
      amount: validated.amount,
      unitId: validated.unitId,
      notes: validated.notes
    };

    const [createdBatchIngredient] = await db.insert(batchIngredients)
      .values(newBatchIngredient)
      .returning();

    const fullIngredient = await db
      .select({
        id: batchIngredients.id,
        batchId: batchIngredients.batchId,
        ingredientId: batchIngredients.ingredientId,
        ingredientName: ingredients.name,
        amount: batchIngredients.amount,
        unitId: batchIngredients.unitId,
        unitName: units.abbreviation,
        notes: batchIngredients.notes
      })
      .from(batchIngredients)
      .innerJoin(ingredients, eq(batchIngredients.ingredientId, ingredients.id))
      .innerJoin(units, eq(batchIngredients.unitId, units.id))
      .where(eq(batchIngredients.id, createdBatchIngredient.id))
      .limit(1);

    return c.json(fullIngredient[0], 201);
  })
  .put('/:batchId/ingredients/:id', zValidator('json', updateBatchIngredientSchema), async (c) => {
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

    const ownsIngredient = await userOwnsBatchIngredient(id, user.id);
    if (!ownsIngredient) {
      return c.json({ error: 'Batch ingredient not found or unauthorized' }, 404);
    }

    if (validated.ingredientId !== undefined && !(await mayKeepOrUseIngredient(id, validated.ingredientId, user.id))) {
      return c.json({ error: 'Ingredient not found' }, 404);
    }

    const [updatedBatchIngredient] = await db.update(batchIngredients)
      .set(validated)
      .where(and(eq(batchIngredients.id, id), eq(batchIngredients.batchId, batchId)))
      .returning();

    if (!updatedBatchIngredient) {
      return c.json({ error: 'Batch ingredient not found' }, 404);
    }

    const fullIngredient = await db
      .select({
        id: batchIngredients.id,
        batchId: batchIngredients.batchId,
        ingredientId: batchIngredients.ingredientId,
        ingredientName: ingredients.name,
        amount: batchIngredients.amount,
        unitId: batchIngredients.unitId,
        unitName: units.abbreviation,
        notes: batchIngredients.notes
      })
      .from(batchIngredients)
      .innerJoin(ingredients, eq(batchIngredients.ingredientId, ingredients.id))
      .innerJoin(units, eq(batchIngredients.unitId, units.id))
      .where(eq(batchIngredients.id, updatedBatchIngredient.id))
      .limit(1);

    return c.json(fullIngredient[0]);
  })
  .delete('/:batchId/ingredients/:id', async (c) => {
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

    const ownsIngredient = await userOwnsBatchIngredient(id, user.id);
    if (!ownsIngredient) {
      return c.json({ error: 'Batch ingredient not found or unauthorized' }, 404);
    }

    const [deletedBatchIngredient] = await db.delete(batchIngredients)
      .where(and(eq(batchIngredients.id, id), eq(batchIngredients.batchId, batchId)))
      .returning();

    if (!deletedBatchIngredient) {
      return c.json({ error: 'Batch ingredient not found' }, 404);
    }

    return c.json({ message: 'Batch ingredient deleted successfully' });
  });

export default batchIngredientsRouter;
