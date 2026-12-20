import { z } from 'zod';

const baseNoteSchema = z.object({
  title: z.string().max(255, 'Title must be less than 255 characters').nullable().optional(),
  content: z.string().max(10000, 'Content must be less than 10,000 characters'),
  date: z.string().datetime(),
});

export const noteSchema = baseNoteSchema.extend({
  id: z.number(),
  batchId: z.number(),
  userId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const createNoteSchema = baseNoteSchema;

export const updateNoteSchema = baseNoteSchema.partial();

export const noteListSchema = z.array(noteSchema);

export type Note = z.infer<typeof noteSchema>;
export type CreateNote = z.infer<typeof createNoteSchema>;
export type UpdateNote = z.infer<typeof updateNoteSchema>;
export type NoteList = z.infer<typeof noteListSchema>;

export const noteDefaults: CreateNote = {
  title: '',
  content: '',
  date: new Date().toISOString(),
};
