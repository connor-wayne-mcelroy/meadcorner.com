import { positiveDecimal } from '@/schemas/decimal';
import { decimal } from '@/utils/decimal';
import { z } from 'zod';

// TOSNA 3.0 Calculator Schema
export const tosna30CalculatorSchema = z.object({
  batchVolume: positiveDecimal,
  originalGravity: z
    .string()
    .refine((s) => decimal(s) > 1 && decimal(s) < 2, 'Enter a gravity above 1.000, such as 1.090.'),
  yeastNutrientFactor: positiveDecimal,
  volumeUnitId: z.number().optional(),
});

export {
  NUTRIENT_FACTORS,
  GOFERM_YAN_PER_GRAM,
  FERMAIDO_EFFECTIVE_YAN,
} from '@meadcorner/brewing/tosna';
