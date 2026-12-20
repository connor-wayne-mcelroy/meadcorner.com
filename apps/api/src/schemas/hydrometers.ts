import { z } from 'zod';

const isoTimestamp = z.string().datetime({ offset: true });

export const renameHydrometerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(50, 'Name must be 50 characters or fewer'),
});

export const attachHydrometerSchema = z.object({
  batchId: z.number().int().positive(),
  backfillFrom: isoTimestamp.optional(),
});

export const attachPreviewQuerySchema = z.object({
  backfillFrom: isoTimestamp,
});

export const calibrateAttachmentSchema = z.object({
  referenceGravity: z.number().min(0.98).max(1.2),
  at: isoTimestamp,
});

// Optional so callers that only know the hydrometer keep working; when given,
// detach refuses if this isn't the hydrometer's open attachment.
export const detachHydrometerQuerySchema = z.object({
  attachmentId: z.coerce.number().int().positive().optional(),
});

export const hydrometerReadingsQuerySchema = z.object({
  maxPoints: z.coerce.number().int().min(10).max(500).optional(),
});

export type RenameHydrometer = z.infer<typeof renameHydrometerSchema>;
export type AttachHydrometer = z.infer<typeof attachHydrometerSchema>;
export type CalibrateAttachment = z.infer<typeof calibrateAttachmentSchema>;
