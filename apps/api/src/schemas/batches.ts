import { z } from "zod";
import { isFirebaseStorageUrl } from "../utils/storageUrls.js";

// Base schema = fields required for creation
const baseBatchSchema = z.object({
    name: z.string().min(1).max(50, { message: 'Name must be less than 50 characters' }),
    description: z.string().max(100, { message: 'Description must be less than 100 characters' }).optional(),
    gallons: z.number().positive({ message: 'Gallons must be > 0' }).max(1000, { message: 'Gallons must be < 1000' }),
    startDate: z.string().datetime(),
    fermentationCompleted: z.boolean().optional(),
    fermentationCompletedAt: z.string().datetime().nullable().optional(),
    color: z.string().max(50, { message: 'Color must be less than 50 characters' }).optional(),
    // The server fetches labelUrl to build label PDFs, so only Firebase Storage
    // download URLs are accepted. Routes also check the file is the caller's.
    labelUrl: z.string().url().max(1000).refine(isFirebaseStorageUrl, {
        message: 'labelUrl must be a Firebase Storage URL',
    }).optional(),
    preferredVolumeUnitId: z.number().positive().optional(),
});


// Create schema = omit system fields
export const createBatchSchema = baseBatchSchema.refine(
    data => !data.fermentationCompleted || Boolean(data.fermentationCompletedAt),
    { path: ['fermentationCompletedAt'], message: 'Required when marking complete' }
);

// Update schema = partial of create + required id
export const updateBatchSchema = baseBatchSchema
    .extend({
        recipeInstructions: z.string().max(10000).nullable(),
    })
    .partial()
    .refine(
        data => !data.fermentationCompleted || Boolean(data.fermentationCompletedAt),
        { path: ['fermentationCompletedAt'], message: 'Required when marking complete' }
    );

// Additional actions
export const duplicateBatchSchema = baseBatchSchema.pick({
    name: true,
    startDate: true,
});

export const togglePublicSchema = z.object({
    isPublic: z.boolean(),
});

// One label sheet job. The clients cap a job at 100 labels in total.
export const MAX_LABELS_PER_JOB = 100;

export const printLabelsSchema = z.array(
    z.object({
        batchId: z.number().positive(),
        count: z.number().int().positive().max(25),
    })
)
    .min(1)
    .max(MAX_LABELS_PER_JOB)
    .refine(
        (items) => items.reduce((sum, i) => sum + i.count, 0) <= MAX_LABELS_PER_JOB,
        { message: `At most ${MAX_LABELS_PER_JOB} labels per job` },
    );


// Types
export type CreateMeadBatch = z.infer<typeof createBatchSchema>;
export type UpdateMeadBatch = z.infer<typeof updateBatchSchema>;
export type DuplicateMeadBatch = z.infer<typeof duplicateBatchSchema>;
export type TogglePublic = z.infer<typeof togglePublicSchema>;
export type PrintLabelsRequest = z.infer<typeof printLabelsSchema>;