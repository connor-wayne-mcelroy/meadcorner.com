import { z } from 'zod';
import { isFirebaseStorageUrl } from '../utils/storageUrls.js';

// Base schema = what’s needed to create a photo
const basePhotoSchema = z.object({
  url: z.string().url('Must be a valid URL').max(1000, 'URL must be less than 1000 characters'),
  caption: z.string().max(10000, 'Caption must be less than 10,000 characters').nullable().optional(),
  date: z.string().datetime().optional(),
});

// Full schema = includes DB fields like id, timestamps, etc.
export const photoSchema = basePhotoSchema.extend({
  id: z.number(),
  batchId: z.number(),
  createdAt: z.string().datetime(),
});

// Derived schemas for use in forms and routes
// New photos take only Firebase Storage download URLs; the route also checks
// the file is the caller's, since clients delete the object a photo URL names.
// Updates never write url, so they still accept rows saved before this rule.
export const createPhotoSchema = basePhotoSchema.extend({
  url: basePhotoSchema.shape.url.refine(isFirebaseStorageUrl, 'URL must be a Firebase Storage URL'),
});

export const updatePhotoSchema = basePhotoSchema.partial();

export const photoListSchema = z.array(photoSchema);

// Types
export type Photo = z.infer<typeof photoSchema>;
export type CreatePhoto = z.infer<typeof createPhotoSchema>;
export type UpdatePhoto = z.infer<typeof updatePhotoSchema>;
export type PhotoList = z.infer<typeof photoListSchema>;
