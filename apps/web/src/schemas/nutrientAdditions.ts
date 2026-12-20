import { z } from 'zod';

const baseNutrientAdditionSchema = z.object({
  ingredientId: z.number(),
  unitId: z.number(),
  amount: z.number().positive('Amount must be a positive number'),
  date: z.string().datetime(),
  note: z.string().max(10000, 'Note must be less than 10,000 characters').nullable().optional(),
});

export const nutrientAdditionSchema = baseNutrientAdditionSchema.extend({
  id: z.number(),
  batchId: z.number(),
  ingredientName: z.string(),
  unitName: z.string(),
  createdAt: z.string().datetime(),
});

export const createNutrientAdditionSchema = baseNutrientAdditionSchema;

export const updateNutrientAdditionSchema = baseNutrientAdditionSchema.partial();

export const nutrientAdditionListSchema = z.array(nutrientAdditionSchema);

export type CreateNutrientAddition = z.infer<typeof createNutrientAdditionSchema>;
export type UpdateNutrientAddition = z.infer<typeof updateNutrientAdditionSchema>;

export const nutrientAdditionDefaults = (): CreateNutrientAddition => ({
  ingredientId: 1,
  amount: 1,
  unitId: 1,
  date: new Date().toISOString(),
  note: '',
});
