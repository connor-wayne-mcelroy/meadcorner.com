import { Hono } from 'hono';
import { db } from '../drizzleClient.js';
import { ingredientCategories, ingredients } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { type InferInsertModel } from 'drizzle-orm';
import type { Variables } from '../types.js';
import { zValidator } from '@hono/zod-validator';
import { createIngredientCategorySchema, updateIngredientCategorySchema } from '../schemas/ingredientCategories.js';

const ADMIN_UID = process.env.ADMIN_UID;

type NewIngredientCategoryType = InferInsertModel<typeof ingredientCategories>;

const checkAdminAccess = (userId: string | null) => {
  if (!userId || userId !== ADMIN_UID) {
    throw new Error('Unauthorized: Admin access required');
  }
};

const ingredientCategoriesRouter = new Hono<{ Variables: Variables }>()
  .get('/', async (c) => {
    const categories = await db.select()
      .from(ingredientCategories)
      .orderBy(ingredientCategories.name);
    return c.json(categories);
  })
  .post('/', zValidator('json', createIngredientCategorySchema), async (c) => {
    const user = c.get('user');
    checkAdminAccess(user.id);

    const validated = c.req.valid('json');
    const newCategory: NewIngredientCategoryType = {
      name: validated.name,
      description: validated.description,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const [createdCategory] = await db.insert(ingredientCategories)
      .values(newCategory)
      .returning();

    return c.json(createdCategory, 201);
  })
  .put('/:id', zValidator('json', updateIngredientCategorySchema), async (c) => {
    const user = c.get('user');
    checkAdminAccess(user.id);

    const id = parseInt(c.req.param('id'));
    const validated = c.req.valid('json');

    const updateData: Partial<typeof ingredientCategories.$inferInsert> = {};
    if (validated.name !== undefined) {
      updateData.name = validated.name;
    }
    if (validated.description !== undefined) {
      updateData.description = validated.description;
    }
    updateData.updatedAt = new Date();

    const [updatedCategory] = await db.update(ingredientCategories)
      .set(updateData)
      .where(eq(ingredientCategories.id, id))
      .returning();

    if (!updatedCategory) {
      return c.json({ error: 'Category not found' }, 404);
    }

    return c.json(updatedCategory);
  })
  .delete('/:id', async (c) => {
    const user = c.get('user');
    checkAdminAccess(user.id);

    const id = parseInt(c.req.param('id'));

    const ingredientsUsingCategory = await db.select()
      .from(ingredients)
      .where(eq(ingredients.categoryId, id))
      .limit(1);

    if (ingredientsUsingCategory.length > 0) {
      return c.json({ error: 'Cannot delete category that is in use by ingredients' }, 400);
    }

    const [deletedCategory] = await db.delete(ingredientCategories)
      .where(eq(ingredientCategories.id, id))
      .returning();

    if (!deletedCategory) {
      return c.json({ error: 'Category not found' }, 404);
    }

    return c.json({ message: 'Category deleted successfully' });
  });

export type IngredientCategoriesType = typeof ingredientCategoriesRouter;
export default ingredientCategoriesRouter;
