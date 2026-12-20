import { z } from 'zod';

const basePhReadingSchemaRaw = z.object({
  phValue: z
    .number()
    .min(0, 'pH value must be at least 0')
    .max(14, 'pH value must be at most 14'),
  date: z.string().datetime().optional(),
  readingDate: z.string().datetime().optional(), // Backwards compatibility
  notes: z.string().max(10000, 'Notes must be less than 10,000 characters').nullable().optional(),
});

const basePhReadingSchema = basePhReadingSchemaRaw
  .refine((data) => data.date || data.readingDate, {
    message: 'Either date or readingDate must be provided',
  })
  .transform((data) => {
    // Prefer 'date' if both are provided, fallback to 'readingDate' for backwards compatibility
    const dateValue = data.date || data.readingDate;
    return {
      ...data,
      date: dateValue,
      readingDate: dateValue, // Include for backwards compatibility in responses
    };
  });

export const phReadingSchema = basePhReadingSchemaRaw
  .extend({
    id: z.number(),
    batchId: z.number(),
    createdAt: z.string().datetime(),
  })
  .transform((data: any) => {
    const dateValue = data.date || data.readingDate;
    return {
      ...data,
      date: dateValue,
      readingDate: dateValue,
    };
  });

export const createPhReadingSchema = basePhReadingSchema;

export const updatePhReadingSchema = basePhReadingSchemaRaw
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

export const phReadingListSchema = z.array(phReadingSchema);

export type PhReading = z.infer<typeof phReadingSchema>;
export type CreatePhReading = z.infer<typeof createPhReadingSchema>;
export type UpdatePhReading = z.infer<typeof updatePhReadingSchema>;
export type PhReadingList = z.infer<typeof phReadingListSchema>;

export const phReadingDefaults: CreatePhReading = {
  phValue: 4.0,
  date: new Date().toISOString(),
  readingDate: new Date().toISOString(),
  notes: '',
}; 