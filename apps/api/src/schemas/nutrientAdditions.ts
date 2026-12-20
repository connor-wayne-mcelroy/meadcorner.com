import { z } from 'zod';

const baseNutrientAdditionSchemaRaw = z.object({
  ingredientId: z.number(),
  unitId: z.number(),
  amount: z.number().positive('Amount must be a positive number'),
  date: z.string().datetime().optional(),
  addedAt: z.string().datetime().optional(), // Backwards compatibility
  note: z.string().max(10000, 'Note must be less than 10,000 characters').nullable().optional(),
});

const baseNutrientAdditionSchema = baseNutrientAdditionSchemaRaw
  .refine((data) => data.date || data.addedAt, {
    message: 'Either date or addedAt must be provided',
  })
  .transform((data) => {
    // Prefer 'date' if both are provided, fallback to 'addedAt' for backwards compatibility
    const dateValue = data.date || data.addedAt;
    return {
      ...data,
      date: dateValue,
      addedAt: dateValue, // Include for backwards compatibility in responses
    };
  });

export const nutrientAdditionSchema = baseNutrientAdditionSchemaRaw
  .extend({
    id: z.number(),
    batchId: z.number(),
    ingredientName: z.string(),
    unitName: z.string(),
    createdAt: z.string().datetime(),
  })
  .transform((data: any) => {
    const dateValue = data.date || data.addedAt;
    return {
      ...data,
      date: dateValue,
      addedAt: dateValue,
    };
  });

export const createNutrientAdditionSchema = baseNutrientAdditionSchema;

export const updateNutrientAdditionSchema = baseNutrientAdditionSchemaRaw
  .partial()
  .refine((data) => {
    // If date fields are provided, at least one must be present
    if (data.date !== undefined || data.addedAt !== undefined) {
      return data.date !== undefined || data.addedAt !== undefined;
    }
    // If no date fields provided, that's fine for partial updates
    return true;
  }, {
    message: 'If providing date fields, either date or addedAt must be provided',
  })
  .transform((data: any) => {
    const dateValue = data.date || data.addedAt;
    return {
      ...data,
      date: dateValue,
      addedAt: dateValue,
    };
  });

export const nutrientAdditionListSchema = z.array(nutrientAdditionSchema);

export type NutrientAddition = z.infer<typeof nutrientAdditionSchema>;
export type CreateNutrientAddition = z.infer<typeof createNutrientAdditionSchema>;
export type UpdateNutrientAddition = z.infer<typeof updateNutrientAdditionSchema>;
export type NutrientAdditionList = z.infer<typeof nutrientAdditionListSchema>;

export const nutrientAdditionDefaults: CreateNutrientAddition = {
  ingredientId: 1,
  amount: 1,
  unitId: 1,
  date: new Date().toISOString(),
  addedAt: new Date().toISOString(),
  note: '',
};
