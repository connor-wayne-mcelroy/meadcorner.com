import { z } from 'zod';
import { decimal } from '@/utils/decimal';
import { honeyUnits } from './ogCalculator';
import { positiveDecimal } from './decimal';

export const stepFeedCalculatorSchema = z.object({
  ...honeyUnits,
  startingVolume: positiveDecimal,
  startingOg: z
    .string()
    .refine(
      (text) => decimal(text) >= 1 && decimal(text) <= 1.3,
      'Use a gravity from 1.000 to 1.300.'
    ),
  targetAbv: positiveDecimal.refine((text) => decimal(text) <= 25, 'Use a target of 25% or less.'),
  numberOfSteps: z
    .string()
    .refine(
      (text) => Number.isInteger(decimal(text)) && decimal(text) >= 1 && decimal(text) <= 10,
      'Choose 1 to 10 whole steps.'
    ),
});

export type StepFeedCalculatorData = z.infer<typeof stepFeedCalculatorSchema>;

export type { StepFeedPlan, StepFeedPlanRow } from '@meadcorner/brewing/stepFeed';
