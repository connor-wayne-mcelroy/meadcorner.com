import { z } from 'zod';

const baseStepFeedSchema = z.object({
  date: z.string().datetime(),
  preFeedingSg: z
    .number()
    .min(0.9, 'Pre-feeding SG must be at least 0.9')
    .max(1.3, 'Pre-feeding SG must be at most 1.3'),
  postFeedingSg: z
    .number()
    .min(0.9, 'Post-feeding SG must be at least 0.9')
    .max(1.3, 'Post-feeding SG must be at most 1.3'),
  volumeChange: z.number().nonnegative('Volume change cannot be negative').nullable().optional(),
  volumeChangeUnitId: z.number().nullable().optional(),
  ingredientsNote: z
    .string()
    .max(1000, 'Ingredients note must be less than 1,000 characters')
    .nullable()
    .optional(),
  notes: z.string().max(10000, 'Notes must be less than 10,000 characters').nullable().optional(),
});

const postGePre = (data: { preFeedingSg?: number; postFeedingSg?: number }) =>
  data.preFeedingSg === undefined ||
  data.postFeedingSg === undefined ||
  data.postFeedingSg >= data.preFeedingSg;

const hasVolumeUnit = (data: {
  volumeChange?: number | null;
  volumeChangeUnitId?: number | null;
}) => data.volumeChange == null || data.volumeChange === 0 || data.volumeChangeUnitId != null;
const volumeMessage = {
  message: 'Choose a unit for the volume change.',
  path: ['volumeChangeUnitId'],
};

export const createStepFeedSchema = baseStepFeedSchema
  .refine(postGePre, {
    message: 'Post-feeding SG must be greater than or equal to pre-feeding SG',
    path: ['postFeedingSg'],
  })
  .refine(hasVolumeUnit, volumeMessage);

export const updateStepFeedSchema = baseStepFeedSchema
  .partial()
  .refine(postGePre, {
    message: 'Post-feeding SG must be greater than or equal to pre-feeding SG',
    path: ['postFeedingSg'],
  })
  .refine(hasVolumeUnit, volumeMessage);

export const stepFeedSchema = baseStepFeedSchema.extend({
  id: z.number(),
  batchId: z.number(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const stepFeedListSchema = z.array(stepFeedSchema);

export type StepFeed = z.infer<typeof stepFeedSchema>;
export type CreateStepFeed = z.infer<typeof createStepFeedSchema>;
export type UpdateStepFeed = z.infer<typeof updateStepFeedSchema>;

export const stepFeedDefaults = (): CreateStepFeed => ({
  date: new Date().toISOString(),
  preFeedingSg: 1.05,
  postFeedingSg: 1.08,
});
