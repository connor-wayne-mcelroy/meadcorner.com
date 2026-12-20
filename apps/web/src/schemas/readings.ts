import { z } from 'zod';

const baseReadingSchema = z.object({
  specificGravity: z
    .number()
    .min(0.8, 'Specific gravity must be at least 0.800')
    .max(1.3, 'Specific gravity must be at most 1.300'),
  date: z.string().datetime(),
  isFinal: z.boolean().optional(),
  notes: z.string().max(10000, 'Notes must be less than 10,000 characters').nullable().optional(),
});

export const readingSchema = baseReadingSchema.extend({
  id: z.number(),
  batchId: z.number(),
  isFinal: z.boolean(),
});

export const createReadingSchema = baseReadingSchema;

export const updateReadingSchema = baseReadingSchema.partial();

export const readingListSchema = z.array(readingSchema);

export type CreateReading = z.infer<typeof createReadingSchema>;
export type UpdateReading = z.infer<typeof updateReadingSchema>;

export const readingDefaults = (): CreateReading => ({
  specificGravity: 1.0,
  date: new Date().toISOString(),
  notes: '',
  isFinal: false,
});
