import { z } from 'zod';

export const ogCalculatorSchema = z.object({
  honeyWeight: z.string().min(1, 'Honey weight is required'),
  waterVolume: z.string().min(1, 'Water volume is required'),
  weightUnit: z.enum(['lbs', 'kg']),
  volumeUnitId: z.number().optional(),
});

export const ogCalculatorDefaults = {
  honeyWeight: '',
  waterVolume: '',
  weightUnit: 'lbs' as const,
  volumeUnitId: undefined,
};

export type OGCalculatorData = z.infer<typeof ogCalculatorSchema>;

export interface OGResult {
  originalGravity: number;
  brix: number;
  potentialABV: number;
}
