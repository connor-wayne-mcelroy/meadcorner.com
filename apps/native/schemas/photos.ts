import { z } from 'zod';

// Base schema = what’s needed to create a photo
const basePhotoSchema = z.object({
  url: z.string().url('Must be a valid URL').max(1000, 'URL must be less than 1000 characters'),
  caption: z.string().max(10000, 'Caption must be less than 10,000 characters').nullable().optional(),
  date: z.string().datetime()
});

// Full schema = includes DB fields like id, timestamps, etc.
export const photoSchema = basePhotoSchema.extend({
  id: z.number(),
  batchId: z.number(),
  createdAt: z.string().datetime(),
});

// Derived schemas for use in forms and routes
export const createPhotoSchema = basePhotoSchema;

export const updatePhotoSchema = basePhotoSchema.partial();

export const photoListSchema = z.array(photoSchema);

// Types
export type CreatePhoto = z.infer<typeof createPhotoSchema>;
export type UpdatePhoto = z.infer<typeof updatePhotoSchema>;
