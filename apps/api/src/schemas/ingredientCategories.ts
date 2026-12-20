import { z } from 'zod';

const baseIngredientCategorySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
  description: z.string().max(5000, 'Description must be less than 5000 characters').nullable().optional(),
});

export const ingredientCategorySchema = baseIngredientCategorySchema.extend({
  id: z.number(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const createIngredientCategorySchema = baseIngredientCategorySchema;

export const updateIngredientCategorySchema = baseIngredientCategorySchema.partial();

export const ingredientCategoryListSchema = z.array(ingredientCategorySchema);

export type IngredientCategory = z.infer<typeof ingredientCategorySchema>;
export type CreateIngredientCategory = z.infer<typeof createIngredientCategorySchema>;
export type UpdateIngredientCategory = z.infer<typeof updateIngredientCategorySchema>;
export type IngredientCategoryList = z.infer<typeof ingredientCategoryListSchema>;
