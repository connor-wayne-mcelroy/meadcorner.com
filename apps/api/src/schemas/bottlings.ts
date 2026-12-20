import { z } from 'zod';

const baseBottlingSchema = z.object({
  date: z.string().datetime(),
  bottleCount: z.number().int().positive('Bottle count must be a positive number'),
  bottleSize: z.number().int().positive('Bottle size must be a positive number'),
  unitId: z.number(),
  carbonationTypeId: z.number(),
  notes: z.string().max(10000, 'Notes must be less than 10,000 characters').nullable().optional(),
});

export const bottlingSchema = baseBottlingSchema.extend({
  id: z.number(),
  batchId: z.number(),
  unitAbbreviation: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const createBottlingSchema = baseBottlingSchema;

export const updateBottlingSchema = baseBottlingSchema.partial();

export const bottlingListSchema = z.array(bottlingSchema);

export type Bottling = z.infer<typeof bottlingSchema>;
export type CreateBottling = z.infer<typeof createBottlingSchema>;
export type UpdateBottling = z.infer<typeof updateBottlingSchema>;
export type BottlingList = z.infer<typeof bottlingListSchema>;

export const bottlingDefaults: CreateBottling = {
  date: new Date().toISOString(),
  bottleCount: 5,
  bottleSize: 750,
  unitId: 11,
  carbonationTypeId: 1,
  notes: '',
};
