import { z } from 'zod';

const baseTastingNoteSchema = z.object({
  rating: z
    .number()
    .int()
    .min(1, 'Rating must be at least 1')
    .max(5, 'Rating must be at most 5'),
  notes: z.string().max(10000, 'Notes must be less than 10,000 characters').optional(),
  date: z.string().datetime(),
});

export const tastingNoteSchema = baseTastingNoteSchema.extend({
  id: z.number(),
  batchId: z.number(),
  userId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const createTastingNoteSchema = baseTastingNoteSchema;

export const updateTastingNoteSchema = baseTastingNoteSchema.partial();

export const tastingNoteListSchema = z.array(tastingNoteSchema);

export type TastingNote = z.infer<typeof tastingNoteSchema>;
export type CreateTastingNote = z.infer<typeof createTastingNoteSchema>;
export type UpdateTastingNote = z.infer<typeof updateTastingNoteSchema>;
export type TastingNoteList = z.infer<typeof tastingNoteListSchema>;

export const tastingNoteDefaults: CreateTastingNote = {
  date: new Date().toISOString(),
  rating: 3,
  notes: '',
};
