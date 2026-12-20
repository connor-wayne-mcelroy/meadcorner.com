import { Hono } from 'hono';
import { db } from '../drizzleClient.js';
import { ingredients, nutrientAdditions } from '../db/schema.js';
import { eq, or, isNull, and, count } from 'drizzle-orm';
import { type InferInsertModel } from 'drizzle-orm';
import type { Variables } from '../types.js';
import { zValidator } from '@hono/zod-validator';
import { createIngredientSchema, updateIngredientSchema } from '../schemas/ingredients.js';

type NewIngredientType = InferInsertModel<typeof ingredients>;

const FOREIGN_KEY_VIOLATION = '23503';

/**
 * drizzle wraps driver errors in DrizzleQueryError, so the pg error code can be
 * one level down.
 */
function isForeignKeyViolation(err: unknown): boolean {
  const codes = [err, (err as { cause?: unknown } | null)?.cause].map(
    (e) => (e as { code?: unknown } | null | undefined)?.code
  );
  return codes.includes(FOREIGN_KEY_VIOLATION);
}

const ingredientsRouter = new Hono<{ Variables: Variables }>()
  .get('/', async (c) => {
    const user = c.get('user');
    const ingredientsList = await db.select()
      .from(ingredients)
      .where(
        or(
          eq(ingredients.userId, user.id),
          isNull(ingredients.userId)
        )
      )
      .orderBy(ingredients.name);
    return c.json(ingredientsList);
  })
  .post('/', zValidator('json', createIngredientSchema), async (c) => {
    const user = c.get('user');
    const validated = c.req.valid('json');
    const newIngredient: NewIngredientType = {
      name: validated.name,
      categoryId: validated.categoryId,
      description: validated.description,
      userId: user.id,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const [createdIngredient] = await db.insert(ingredients)
      .values(newIngredient)
      .returning();

    return c.json(createdIngredient, 201);
  })
  .put('/:id', zValidator('json', updateIngredientSchema), async (c) => {
    const user = c.get('user');
    const id = parseInt(c.req.param('id'));
    const validated = c.req.valid('json');

    const existingIngredient = await db.select()
      .from(ingredients)
      .where(
        and(
          eq(ingredients.id, id),
          or(
            eq(ingredients.userId, user.id),
            isNull(ingredients.userId)
          )
        )
      )
      .limit(1);

    if (!existingIngredient.length) {
      return c.json({ error: 'Ingredient not found or unauthorized' }, 404);
    }

    // Updating a canonical (global) ingredient clones it into a user-owned copy.
    if (!existingIngredient[0].userId) {
      const newIngredient: NewIngredientType = {
        name: validated.name || existingIngredient[0].name,
        categoryId: validated.categoryId || existingIngredient[0].categoryId,
        description: validated.description || existingIngredient[0].description,
        userId: user.id,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const [createdIngredient] = await db.insert(ingredients)
        .values(newIngredient)
        .returning();

      return c.json(createdIngredient);
    }

    const updateData: Partial<typeof ingredients.$inferInsert> = {};
    if (validated.name !== undefined) {
      updateData.name = validated.name;
    }
    if (validated.categoryId !== undefined) {
      updateData.categoryId = validated.categoryId;
    }
    if (validated.description !== undefined) {
      updateData.description = validated.description;
    }
    updateData.updatedAt = new Date();

    const [updatedIngredient] = await db.update(ingredients)
      .set(updateData)
      .where(eq(ingredients.id, id))
      .returning();

    return c.json(updatedIngredient);
  })
  .delete('/:id', async (c) => {
    const user = c.get('user');
    const id = parseInt(c.req.param('id'));

    const existingIngredient = await db.select()
      .from(ingredients)
      .where(
        and(
          eq(ingredients.id, id),
          eq(ingredients.userId, user.id)
        )
      )
      .limit(1);

    if (!existingIngredient.length) {
      return c.json({ error: 'Ingredient not found or unauthorized' }, 404);
    }

    const { name } = existingIngredient[0];

    // nutrient_additions references ingredients with ON DELETE NO ACTION, so a
    // referenced ingredient makes the delete raise 23503. Report that as a
    // conflict the user can act on rather than letting it surface as a 500.
    const [{ value: additionCount }] = await db
      .select({ value: count() })
      .from(nutrientAdditions)
      .where(eq(nutrientAdditions.ingredientId, id));

    if (additionCount > 0) {
      return c.json({
        error: `"${name}" is used in ${additionCount} journal ${additionCount === 1 ? 'entry' : 'entries'} and can't be deleted. Remove ${additionCount === 1 ? 'that entry' : 'those entries'} first.`
      }, 409);
    }

    try {
      await db.delete(ingredients)
        .where(eq(ingredients.id, id))
        .returning();
    } catch (err) {
      // Backstop for references the count above doesn't cover — another table
      // gaining a restrictive FK, or a row written between the check and here.
      if (isForeignKeyViolation(err)) {
        return c.json({
          error: `"${name}" is still in use elsewhere and can't be deleted.`
        }, 409);
      }
      throw err;
    }

    return c.json({ message: 'Ingredient deleted successfully' });
  });

export type IngredientsType = typeof ingredientsRouter;
export default ingredientsRouter;
