import { z } from "zod";
import { publicBatchSchema } from "./publicBatch";

// Base schemas
export const tagSetSchema = z.object({
  id: z.number(),
  userId: z.string(),
  createdAt: z.string().datetime()
});

export const tagSchema = z.object({
  id: z.number(),
  userId: z.string(),
  token: z.string().length(32),
  assignedBatchId: z.number().nullable(),
  tagSetId: z.number().nullable(),
  recipientName: z.string().nullable().optional(),
  personalNote: z.string().nullable().optional(),
  reviewText: z.string().nullable(),
  reviewCreatedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  assignedAt: z.string().datetime().nullable()
});



// Request schemas
export const generateTagsSchema = z.object({
  // No parameters needed - pack size is controlled by the system
});

export const assignTagSchema = z.object({
  token: z.string().length(32),
  batchId: z.number()
});

export const resetTagSchema = z.object({
  token: z.string().length(32)
});

export const createReviewSchema = z.object({
  reviewText: z.string().min(1).max(10000)
});

export const updateRecipientInfoSchema = z.object({
  recipientName: z.string().min(1).max(100).nullable().optional(),
  personalNote: z.string().max(10000).nullable().optional()
});

// Response schemas
export const tagWithBatchSchema = tagSchema.extend({
  batch: z.object({
    id: z.number(),
    name: z.string(),
    description: z.string().nullable(),
    gallons: z.number(),
    startDate: z.string().datetime(),
    isPublic: z.boolean(),
    fermentationCompleted: z.boolean()
  }).nullable()
});

export const generateTagsResponseSchema = z.object({
  tagSet: tagSetSchema,
  tags: z.array(tagSchema)
});

// Public tag response schema (for getting tag data)
// Public tag routes don't expose the owner's uid (the API is dropping it), so
// they mustn't require it.
const publicTagSchema = tagSchema.omit({ userId: true });

export const publicTagResponseSchema = z.object({
  success: z.boolean(),
  data: z.union([
    // Assigned tag response
    z.object({
      tag: publicTagSchema,
      batchDetails: publicBatchSchema
    }),
    // Unassigned tag response
    z.object({
      id: z.number(),
      token: z.string().length(32),
      assigned: z.boolean(),
      recipientName: z.string().nullable(),
      personalNote: z.string().nullable(),
      reviewText: z.string().nullable(),
      reviewCreatedAt: z.string().datetime().nullable(),
      canSubmitReview: z.boolean()
    })
  ])
});

// Public review response schema (for submitting reviews)
export const publicReviewResponseSchema = z.object({
  success: z.boolean(),
  data: publicTagSchema
});

// Query schemas
export const getTagsQuerySchema = z.object({
  // No filtering parameters - simplified API
});

export const getTagByTokenSchema = z.object({
  token: z.string().length(32)
}); 

// Type exports
export type TagSet = z.infer<typeof tagSetSchema>;
export type Tag = z.infer<typeof tagSchema>;
export type GenerateTagsRequest = z.infer<typeof generateTagsSchema>;
export type AssignTagRequest = z.infer<typeof assignTagSchema>;
export type ResetTagRequest = z.infer<typeof resetTagSchema>;
export type CreateReviewRequest = z.infer<typeof createReviewSchema>;
export type UpdateRecipientInfoRequest = z.infer<typeof updateRecipientInfoSchema>;
export type TagWithBatch = z.infer<typeof tagWithBatchSchema>;
export type GenerateTagsResponse = z.infer<typeof generateTagsResponseSchema>;
export type PublicTagResponse = z.infer<typeof publicTagResponseSchema>;
export type PublicReviewResponse = z.infer<typeof publicReviewResponseSchema>;

export type GetTagsQuery = z.infer<typeof getTagsQuerySchema>;
export type GetTagByTokenRequest = z.infer<typeof getTagByTokenSchema>;