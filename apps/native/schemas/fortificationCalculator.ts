import { z } from 'zod';

export const fortificationCalculatorSchema = z
  .object({
    mode: z.enum(['solveSpirit', 'solveAbv']),
    batchVolume: z.number().min(0.1, 'Batch volume must be greater than 0'),
    currentABV: z.number().min(0).max(25),
    spiritABV: z.number().min(0.1, 'Spirit ABV must be greater than 0').max(100),
    targetABV: z.number().min(0).max(100).optional(),
    spiritVolume: z.number().min(0).optional(),
    volumeUnit: z.enum(['gal', 'L']),
  })
  .refine(
    (data) => {
      if (data.mode !== 'solveSpirit') return true;
      return typeof data.targetABV === 'number' && data.targetABV > 0;
    },
    {
      message: 'Target ABV is required',
      path: ['targetABV'],
    }
  )
  .refine(
    (data) => {
      if (data.mode !== 'solveSpirit') return true;
      if (typeof data.targetABV !== 'number') return true;
      return data.targetABV > data.currentABV;
    },
    {
      message: 'Target ABV must be greater than current ABV',
      path: ['targetABV'],
    }
  )
  .refine(
    (data) => {
      if (data.mode !== 'solveSpirit') return true;
      if (typeof data.targetABV !== 'number') return true;
      return data.spiritABV > data.targetABV;
    },
    {
      message: 'Spirit ABV must be greater than target ABV to reach it',
      path: ['targetABV'],
    }
  )
  .refine(
    (data) => {
      if (data.mode !== 'solveAbv') return true;
      return typeof data.spiritVolume === 'number' && data.spiritVolume > 0;
    },
    {
      message: 'Spirit volume is required and must be greater than 0',
      path: ['spiritVolume'],
    }
  );

export const fortificationCalculatorDefaults = {
  mode: 'solveSpirit' as const,
  batchVolume: undefined,
  currentABV: undefined,
  spiritABV: undefined,
  targetABV: undefined,
  spiritVolume: undefined,
  volumeUnit: 'gal' as const,
};

export type FortificationCalculatorData = z.infer<typeof fortificationCalculatorSchema>;
