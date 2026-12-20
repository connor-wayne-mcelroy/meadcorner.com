import { z } from 'zod';

const basePhReadingSchema = z.object({
  phValue: z.number().min(0, 'pH value must be at least 0').max(14, 'pH value must be at most 14'),
  date: z.string().datetime(),
  notes: z.string().max(10000, 'Notes must be less than 10,000 characters').nullable().optional(),
});

export const phReadingSchema = basePhReadingSchema.extend({
  id: z.number(),
  batchId: z.number(),
  createdAt: z.string().datetime(),
});

export const createPhReadingSchema = basePhReadingSchema;

export const updatePhReadingSchema = basePhReadingSchema.partial();

export const phReadingListSchema = z.array(phReadingSchema);

export type CreatePhReading = z.infer<typeof createPhReadingSchema>;
export type UpdatePhReading = z.infer<typeof updatePhReadingSchema>;

export const phReadingDefaults = (): CreatePhReading => ({
  phValue: 4.0,
  date: new Date().toISOString(),
  notes: '',
});
