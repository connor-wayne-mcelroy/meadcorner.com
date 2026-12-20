import { z } from 'zod';

const baseUnitSchema = z.object({
  name: z.string().min(1, 'Name is required').max(50, 'Name must be less than 50 characters'),
  abbreviation: z.string().min(1, 'Abbreviation is required').max(10, 'Abbreviation must be less than 10 characters'),
});

export const unitSchema = baseUnitSchema.extend({
  id: z.number(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const createUnitSchema = baseUnitSchema;

export const updateUnitSchema = baseUnitSchema.partial();

export const unitListSchema = z.array(unitSchema);

export type Unit = z.infer<typeof unitSchema>;
export type CreateUnit = z.infer<typeof createUnitSchema>;
export type UpdateUnit = z.infer<typeof updateUnitSchema>;
export type UnitList = z.infer<typeof unitListSchema>;
