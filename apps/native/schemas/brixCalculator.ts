import { z } from 'zod';
import { gravity, brix } from './decimal';
export const brixCalculatorSchema = z.discriminatedUnion('from', [
  z.object({ from: z.literal('brix'), reading: brix }),
  z.object({ from: z.literal('sg'), reading: gravity }),
]);
export type BrixCalculatorData = z.infer<typeof brixCalculatorSchema>;
