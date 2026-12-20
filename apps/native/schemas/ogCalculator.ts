import { z } from 'zod';
import { positiveDecimal } from './decimal';
export const honeyUnits = { weightUnit: z.enum(['lbs', 'kg']), volumeUnit: z.enum(['gal', 'L']) };
export const ogCalculatorSchema = z.object({
  ...honeyUnits,
  honeyWeight: positiveDecimal,
  waterVolume: positiveDecimal,
});
export type OGCalculatorData = z.infer<typeof ogCalculatorSchema>;
