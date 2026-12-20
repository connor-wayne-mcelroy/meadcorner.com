import { z } from 'zod';

export const tosnaCalculatorSchema = z.object({
  batchVolume: z.string().min(1, 'Batch volume is required'),
  originalGravity: z.string().min(1, 'Original gravity is required'),
  yeastNutrientFactor: z.string().min(1, 'Yeast nutrient factor is required'),
  volumeUnitId: z.number().optional(),
});

export const tosnaCalculatorDefaults = {
  batchVolume: '',
  originalGravity: '',
  yeastNutrientFactor: '9', // Default to medium
  volumeUnitId: undefined,
};

export type TOSNACalculatorData = z.infer<typeof tosnaCalculatorSchema>;

export interface FeedingSchedule {
  day: number;
  amount_g: number;
  description: string;
}

export interface TOSNA30Result {
  totalYAN_mg: number;
  goFermAmount_g: number;
  goFermYAN_mg: number;
  fermaidO_total_g: number;
  fermaidO_per_feeding_g: number;
  feedingSchedule: FeedingSchedule[];
  brix: number;
  yanPerLiter: number;
} 