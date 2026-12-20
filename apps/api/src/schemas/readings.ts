import { z } from 'zod';

const baseReadingSchemaRaw = z.object({
  specificGravity: z
    .number()
    .min(0.8, 'Specific gravity must be at least 0.800')
    .max(1.3, 'Specific gravity must be at most 1.300'),
  date: z.string().datetime().optional(),
  readingDate: z.string().datetime().optional(), // Backwards compatibility
  isFinal: z.boolean().optional(),
  notes: z.string().max(10000, 'Notes must be less than 10,000 characters').nullable().optional(),
});

const hasDate = (data: { date?: string; readingDate?: string }) => Boolean(data.date || data.readingDate);
const hasDateMessage = { message: 'Either date or readingDate must be provided' };
// Prefer 'date' if both are provided, fallback to 'readingDate' for backwards compatibility
function settleDate<T extends { date?: string; readingDate?: string }>(data: T) {
  const dateValue = data.date || data.readingDate;
  return {
    ...data,
    date: dateValue,
    readingDate: dateValue, // Include for backwards compatibility in responses
  };
}

export const readingSchema = baseReadingSchemaRaw
  .extend({
    id: z.number(),
    batchId: z.number(),
    isFinal: z.boolean(),
  })
  .transform((data: any) => {
    const dateValue = data.date || data.readingDate;
    return {
      ...data,
      date: dateValue,
      readingDate: dateValue,
    };
  });

// completeBatch: with isFinal, also mark the batch complete on the reading's date, in the same
// transaction. The MCP connector sends it; the web app makes the two calls itself.
export const createReadingSchema = baseReadingSchemaRaw
  .extend({ completeBatch: z.boolean().optional() })
  .refine(hasDate, hasDateMessage)
  .transform(settleDate);

export const updateReadingSchema = baseReadingSchemaRaw
  .partial()
  .refine((data) => {
    // If date fields are provided, at least one must be present
    if (data.date !== undefined || data.readingDate !== undefined) {
      return data.date !== undefined || data.readingDate !== undefined;
    }
    // If no date fields provided, that's fine for partial updates
    return true;
  }, {
    message: 'If providing date fields, either date or readingDate must be provided',
  })
  .transform((data: any) => {
    const dateValue = data.date || data.readingDate;
    return {
      ...data,
      date: dateValue,
      readingDate: dateValue,
    };
  });

export const readingListSchema = z.array(readingSchema);

export type Reading = z.infer<typeof readingSchema>;
export type CreateReading = z.infer<typeof createReadingSchema>;
export type UpdateReading = z.infer<typeof updateReadingSchema>;

export const readingDefaults: CreateReading = {
  specificGravity: 1.0,
  date: new Date().toISOString(),
  readingDate: new Date().toISOString(),
  notes: '',
  isFinal: false,
};
