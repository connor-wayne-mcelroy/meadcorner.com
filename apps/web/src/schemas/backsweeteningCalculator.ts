import { decimal } from '@meadcorner/brewing/decimal';
import { z } from 'zod';

export const backsweeteningCalculatorSchema = z
  .object({
    batchVolume: z.string().min(1, 'Batch volume is required'),
    currentGravity: z.string().min(1, 'Current gravity is required'),
    desiredFinalGravity: z.string().min(1, 'Desired final gravity is required'),
    currentABV: z.string().optional(),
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
      const currentGravity = decimal(data.currentGravity);
      return !isNaN(currentGravity) && currentGravity > 0;
    },
    {
      message: 'Please enter a valid positive number for current gravity',
      path: ['currentGravity'],
    }
  )
  .refine(
    (data) => {
      const desiredGravity = decimal(data.desiredFinalGravity);
      return !isNaN(desiredGravity) && desiredGravity > 0;
    },
    {
      message: 'Please enter a valid positive number for desired final gravity',
      path: ['desiredFinalGravity'],
    }
  )
  .refine(
    (data) => {
      const currentGravity = decimal(data.currentGravity);
      const desiredGravity = decimal(data.desiredFinalGravity);
      return !isNaN(currentGravity) && !isNaN(desiredGravity) && desiredGravity > currentGravity;
    },
    {
      message: 'Desired final gravity must be greater than current gravity for backsweetening',
      path: ['desiredFinalGravity'],
    }
  )
  .refine(
    (data) => {
      if (data.currentABV && data.currentABV !== '') {
        const abv = decimal(data.currentABV);
        return !isNaN(abv) && abv >= 0 && abv <= 25; // Reasonable ABV range
      }
      return true;
    },
    {
      message: 'Please enter a valid ABV between 0 and 25%',
      path: ['currentABV'],
    }
  );

export const backsweeteningCalculatorDefaults = {
  batchVolume: '',
  currentGravity: '',
  desiredFinalGravity: '',
  currentABV: '',
  volumeUnitId: undefined,
};

export type BacksweeteningCalculatorData = z.infer<typeof backsweeteningCalculatorSchema>;
