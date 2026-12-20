import { z } from 'zod';

const baseIngredientSchema = z.object({
  name: z.string().min(1, 'Ingredient name is required').max(255, 'Name must be less than 255 characters'),
  categoryId: z.number(),
  description: z.string().max(5000, 'Description must be less than 5000 characters').nullable().optional(),
});

export const ingredientSchema = baseIngredientSchema.extend({
  id: z.number(),
  userId: z.string().nullable(),
  key: z.string().max(50, 'Key must be less than 50 characters').nullable().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const createIngredientSchema = baseIngredientSchema;

export const updateIngredientSchema = baseIngredientSchema.partial();

export const ingredientListSchema = z.array(ingredientSchema);

export type Ingredient = z.infer<typeof ingredientSchema>;
export type CreateIngredient = z.infer<typeof createIngredientSchema>;
export type UpdateIngredient = z.infer<typeof updateIngredientSchema>;
export type IngredientList = z.infer<typeof ingredientListSchema>;

export const ingredientDefaults: CreateIngredient = {
  name: '',
  categoryId: 0,
  description: '',
};
