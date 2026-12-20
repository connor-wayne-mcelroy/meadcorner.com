import { z } from 'zod';

const fahrenheit = z.object({
  unit: z.literal('F'),
  temperature: z
    .number()
    .min(20, 'Temperature must be at least 20\u00b0F')
    .max(140, 'Temperature must be at most 140\u00b0F'),
});

const celsius = z.object({
  unit: z.literal('C'),
  temperature: z
    .number()
    .min(-7, 'Temperature must be at least -7\u00b0C')
    .max(60, 'Temperature must be at most 60\u00b0C'),
});

const common = z.object({
  date: z.string().datetime(),
  notes: z.string().max(10000, 'Notes must be less than 10,000 characters').nullable().optional(),
});

export const createTemperatureReadingSchema = z.discriminatedUnion('unit', [
  fahrenheit.merge(common),
  celsius.merge(common),
]);

export const updateTemperatureReadingSchema = z.discriminatedUnion('unit', [
  fahrenheit
    .merge(common)
    .partial()
    .extend({ unit: z.literal('F') }),
  celsius
    .merge(common)
    .partial()
    .extend({ unit: z.literal('C') }),
]);

export type TemperatureUnit = 'F' | 'C';
export type CreateTemperatureReading = z.infer<typeof createTemperatureReadingSchema>;
export type UpdateTemperatureReading = z.infer<typeof updateTemperatureReadingSchema>;

export const temperatureReadingDefaults = (): CreateTemperatureReading => ({
  unit: 'F',
  temperature: 68,
  date: new Date().toISOString(),
  notes: '',
});
