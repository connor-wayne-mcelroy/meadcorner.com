import { z } from 'zod';

const fahrenheitReading = z.object({
  unit: z.literal('F'),
  temperature: z
    .number()
    .min(20, 'Temperature must be at least 20\u00b0F')
    .max(140, 'Temperature must be at most 140\u00b0F'),
});

const celsiusReading = z.object({
  unit: z.literal('C'),
  temperature: z
    .number()
    .min(-7, 'Temperature must be at least -7\u00b0C')
    .max(60, 'Temperature must be at most 60\u00b0C'),
});

const commonFields = z.object({
  date: z.string().datetime().optional(),
  notes: z.string().max(10000, 'Notes must be less than 10,000 characters').nullable().optional(),
});

const createFahrenheit = fahrenheitReading.merge(commonFields);
const createCelsius = celsiusReading.merge(commonFields);

export const createTemperatureReadingSchema = z.discriminatedUnion('unit', [createFahrenheit, createCelsius]);

const updateFahrenheit = fahrenheitReading.merge(commonFields).partial().extend({ unit: z.literal('F') });
const updateCelsius = celsiusReading.merge(commonFields).partial().extend({ unit: z.literal('C') });

export const updateTemperatureReadingSchema = z.discriminatedUnion('unit', [updateFahrenheit, updateCelsius]);

export const temperatureReadingSchema = z.object({
  id: z.number(),
  batchId: z.number(),
  date: z.string().datetime(),
  temperature: z.number(),
  unit: z.enum(['F', 'C']),
  notes: z.string().nullable().optional(),
  createdAt: z.string().datetime(),
});

export const temperatureReadingListSchema = z.array(temperatureReadingSchema);

export type TemperatureReading = z.infer<typeof temperatureReadingSchema>;
export type CreateTemperatureReading = z.infer<typeof createTemperatureReadingSchema>;
export type UpdateTemperatureReading = z.infer<typeof updateTemperatureReadingSchema>;
export type TemperatureReadingList = z.infer<typeof temperatureReadingListSchema>;
