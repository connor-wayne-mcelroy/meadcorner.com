import { z } from 'zod';

// Base schema = used for create
const baseBatchIngredientSchema = z.object({
  ingredientId: z.number(),
  amount: z.number().positive('Amount must be a positive number'),
  unitId: z.number(),
  notes: z.string().max(10000, 'Notes must be less than 10,000 characters').nullable().optional(),
});

// Full schema = shape returned from API (e.g. GET /batch/:id)
export const batchIngredientSchema = baseBatchIngredientSchema.extend({
  id: z.number(),
  batchId: z.number(),
  ingredientName: z.string(),
  categoryName: z.string(),
  unitName: z.string(),
});

// Derived schemas for use in routes
export const createBatchIngredientSchema = baseBatchIngredientSchema;

export const updateBatchIngredientSchema = baseBatchIngredientSchema.partial();

export const batchIngredientListSchema = z.array(batchIngredientSchema);

// Types
export type BatchIngredient = z.infer<typeof batchIngredientSchema>;
export type CreateBatchIngredient = z.infer<typeof createBatchIngredientSchema>;
export type UpdateBatchIngredient = z.infer<typeof updateBatchIngredientSchema>;
export type BatchIngredientList = z.infer<typeof batchIngredientListSchema>;

// Frontend-only: default values for initializing forms
export const batchIngredientDefaults: CreateBatchIngredient = {
  ingredientId: 1,
  amount: 1,
  unitId: 1,
  notes: '',
};
