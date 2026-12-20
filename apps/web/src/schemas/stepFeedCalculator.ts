import { z } from 'zod';

export const stepFeedCalculatorSchema = z.object({
  startingVolume: z.string().min(1, 'Starting volume is required'),
  startingOg: z.string().min(1, 'Starting OG is required'),
  targetAbv: z.string().min(1, 'Target ABV is required'),
  numberOfSteps: z.string().min(1, 'Number of steps is required'),
  weightUnit: z.enum(['lbs', 'kg']),
  volumeUnitId: z.number().optional(),
});

export const stepFeedCalculatorDefaults = {
  startingVolume: '',
  startingOg: '1.090',
  targetAbv: '14',
  numberOfSteps: '3',
  weightUnit: 'lbs' as const,
  volumeUnitId: undefined,
};

export type StepFeedCalculatorData = z.infer<typeof stepFeedCalculatorSchema>;

export type { StepFeedPlan, StepFeedPlanRow } from '@meadcorner/brewing/stepFeed';
