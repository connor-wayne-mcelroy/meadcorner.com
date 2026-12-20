import { decimal } from '@meadcorner/brewing/decimal';
import { z } from 'zod';

export const fortificationCalculatorSchema = z
  .object({
    mode: z.enum(['solveSpirit', 'solveAbv']),
    batchVolume: z.string().min(1, 'Batch volume is required'),
    currentABV: z.string().min(1, 'Current ABV is required'),
    spiritABV: z.string().min(1, 'Spirit ABV is required'),
    targetABV: z.string().optional(),
    spiritVolume: z.string().optional(),
    volumeUnitId: z.number().optional(),
  })
  .refine(
    (data) => {
      const volume = decimal(data.batchVolume);
      return !isNaN(volume) && volume > 0;
    },
    {
      message: 'Please enter a valid positive number for batch volume',
      path: ['batchVolume'],
    }
  )
  .refine(
    (data) => {
      const abv = decimal(data.currentABV);
      return !isNaN(abv) && abv >= 0 && abv <= 25;
    },
    {
      message: 'Please enter a valid current ABV between 0 and 25%',
      path: ['currentABV'],
    }
  )
  .refine(
    (data) => {
      const abv = decimal(data.spiritABV);
      return !isNaN(abv) && abv > 0 && abv <= 100;
    },
    {
      message: 'Please enter a valid spirit ABV between 0 and 100%',
      path: ['spiritABV'],
    }
  )
  .refine(
    (data) => {
      if (data.mode !== 'solveSpirit') return true;
      if (!data.targetABV || data.targetABV === '') return false;
      const target = decimal(data.targetABV);
      return !isNaN(target) && target > 0 && target <= 100;
    },
    {
      message: 'Please enter a valid target ABV between 0 and 100%',
      path: ['targetABV'],
    }
  )
  .refine(
    (data) => {
      if (data.mode !== 'solveSpirit') return true;
      const target = decimal(data.targetABV ?? '');
      const current = decimal(data.currentABV);
      if (isNaN(target) || isNaN(current)) return true;
      return target > current;
    },
    {
      message: 'Target ABV must be greater than current ABV',
      path: ['targetABV'],
    }
  )
  .refine(
    (data) => {
      if (data.mode !== 'solveSpirit') return true;
      const target = decimal(data.targetABV ?? '');
      const spirit = decimal(data.spiritABV);
      if (isNaN(target) || isNaN(spirit)) return true;
      return spirit > target;
    },
    {
      message: 'Spirit ABV must be greater than target ABV to reach it',
      path: ['targetABV'],
    }
  )
  .refine(
    (data) => {
      if (data.mode !== 'solveAbv') return true;
      if (!data.spiritVolume || data.spiritVolume === '') return false;
      const volume = decimal(data.spiritVolume);
      return !isNaN(volume) && volume > 0;
    },
    {
      message: 'Please enter a valid positive number for spirit volume',
      path: ['spiritVolume'],
    }
  );

export const fortificationCalculatorDefaults = {
  mode: 'solveSpirit' as const,
  batchVolume: '',
  currentABV: '',
  spiritABV: '',
  targetABV: '',
  spiritVolume: '',
  volumeUnitId: undefined,
};

export type FortificationCalculatorData = z.infer<typeof fortificationCalculatorSchema>;
