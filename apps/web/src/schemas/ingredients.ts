import { z } from 'zod';

const baseIngredientSchema = z.object({
  name: z.string().min(1, 'Ingredient name is required').max(255, 'Name must be less than 255 characters'),
  categoryId: z.number().int().positive('Category is required').optional(),
  description: z.string().max(5000, 'Description must be less than 5000 characters').nullable().optional(),
});

export const createIngredientSchema = baseIngredientSchema.refine(
  (data) => data.categoryId !== undefined && data.categoryId > 0,
  {
    message: 'Category is required',
    path: ['categoryId'],
  }
);

export const updateIngredientSchema = baseIngredientSchema.partial();

export type CreateIngredient = z.infer<typeof createIngredientSchema>;
export type UpdateIngredient = z.infer<typeof updateIngredientSchema>;

export const ingredientDefaults: CreateIngredient = {
  name: '',
  categoryId: undefined,
  description: '',
};
