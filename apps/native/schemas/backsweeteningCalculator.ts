import { z } from 'zod';

export const backsweeteningCalculatorSchema = z
  .object({
    batchVolume: z.number().min(0.1, 'Batch volume must be greater than 0'),
    currentGravity: z.number().min(0.1, 'Current gravity must be greater than 0'),
    desiredFinalGravity: z.number().min(0.1, 'Desired final gravity must be greater than 0'),
    currentABV: z.number().min(0).max(25).optional(),
    volumeUnit: z.enum(['gal', 'L']),
  })
  .refine(
    (data) => {
      return data.desiredFinalGravity > data.currentGravity;
    },
    {
      message: 'Desired final gravity must be greater than current gravity for backsweetening',
      path: ['desiredFinalGravity'],
    }
  );

export const backsweeteningCalculatorDefaults = {
  batchVolume: undefined,
  currentGravity: undefined,
  desiredFinalGravity: undefined,
  currentABV: undefined,
  volumeUnit: 'gal' as const,
};

export type BacksweeteningCalculatorData = z.infer<typeof backsweeteningCalculatorSchema>;
