import { z } from 'zod';

// Base schema = fields required for creation
const baseBatchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a batch name')
    .max(50, { message: 'Use 50 characters or fewer' }),
  description: z.string().max(100, { message: 'Use 100 characters or fewer' }).optional(),
  gallons: z
    .number()
    .positive({ message: 'Gallons must be > 0' })
    .max(1000, { message: 'Gallons must be < 1000' }),
  startDate: z.string().datetime(),
  fermentationCompleted: z.boolean().optional(),
  fermentationCompletedAt: z.string().datetime().nullable().optional(),
  color: z.string().max(50, { message: 'Color must be less than 50 characters' }).optional(),
  preferredVolumeUnitId: z.number(),
});

// Response schema = base + backend-generated fields
export const batchSchema = baseBatchSchema.extend({
  id: z.number(),
  isPublic: z.boolean(),
  showInCommunity: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  description: z.string().max(500).nullable(), // force `nullable` for consistency with frontend
  fermentationCompleted: z.boolean(), // force defined boolean (no optional)
  recipeInstructions: z.string().max(10000).nullable(),
  color: z.string().max(50, { message: 'Color must be less than 50 characters' }).nullable(),
  preferredVolumeUnitId: z.number().nullable(),
  unitKey: z.string().nullable(),
  unitName: z.string().nullable(),
  unitAbbreviation: z.string().nullable(),
  publicImportCount: z.number().nullable(),
  publicViewCount: z.number().nullable(),
  latestPhoto: z.string().nullable().optional(),
  labelUrl: z.string().url().max(1000).nullable().optional(),
});

// Create schema = omit system fields
export const createBatchSchema = baseBatchSchema.refine(
  (data) => !data.fermentationCompleted || Boolean(data.fermentationCompletedAt),
  { path: ['fermentationCompletedAt'], message: 'Required when marking complete' }
);

// Update schema = partial of create + required id
export const updateBatchSchema = baseBatchSchema
  .extend({
    recipeInstructions: z.string().max(10000).nullable(),
    labelUrl: z.string().url().max(1000).nullable().optional(),
  })
  .partial()
  .refine((data) => !data.fermentationCompleted || Boolean(data.fermentationCompletedAt), {
    path: ['fermentationCompletedAt'],
    message: 'Required when marking complete',
  });

// Additional actions
export const duplicateBatchSchema = baseBatchSchema.pick({
  name: true,
  startDate: true,
});

export const togglePublicSchema = z.object({
  isPublic: z.boolean(),
});

export const toggleCommunitySchema = z.object({
  showInCommunity: z.boolean(),
});

// Community batch schema = batch with photos array
export const communityBatchSchema = batchSchema.extend({
  photos: z.array(
    z.object({
      id: z.number(),
      batchId: z.number(),
      url: z.string().url(),
      caption: z.string().nullable().optional(),
      date: z.string().datetime().optional(),
      createdAt: z.string().datetime(),
    })
  ),
});

export const communityBatchListSchema = z.array(communityBatchSchema);

// Arrays
export const batchListSchema = z.array(batchSchema);

// Types
export type CreateMeadBatch = z.infer<typeof createBatchSchema>;
export type UpdateMeadBatch = z.infer<typeof updateBatchSchema>;
export type DuplicateMeadBatch = z.infer<typeof duplicateBatchSchema>;
export type TogglePublic = z.infer<typeof togglePublicSchema>;
export type ToggleCommunity = z.infer<typeof toggleCommunitySchema>;
