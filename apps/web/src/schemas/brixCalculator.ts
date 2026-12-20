import { decimal } from '@meadcorner/brewing/decimal';
import { z } from 'zod';

export const brixCalculatorSchema = z
  .object({
    brix: z.string().optional(),
    sg: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.brix && data.brix !== '') {
        const brix = decimal(data.brix);
        return !isNaN(brix) && brix >= 0;
      }
      return true;
    },
    {
      message: 'Please enter a valid positive number for Brix',
      path: ['brix'],
    }
  )
  .refine(
    (data) => {
      if (data.sg && data.sg !== '') {
        const sg = decimal(data.sg);
        return !isNaN(sg) && sg > 0;
      }
      return true;
    },
    {
      message: 'Please enter a valid positive number for Specific Gravity',
      path: ['sg'],
    }
  );

export const brixCalculatorDefaults = {
  brix: '',
  sg: '',
};

export type BrixCalculatorData = z.infer<typeof brixCalculatorSchema>;
