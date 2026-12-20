import { gravityToBrix } from './gravity';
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

export interface TOSNA30CalculatorData {
  batchVolume: string;
  originalGravity: string;
  yeastNutrientFactor: string;
  volumeUnitId?: number;
}

export interface NutrientFactor {
  value: string;
  label: string;
  description: string;
}

export const NUTRIENT_FACTORS: NutrientFactor[] = [
  { value: '7.5', label: 'Low (7.5)', description: 'Low nutrient requirement' },
  { value: '9', label: 'Medium (9)', description: 'Medium nutrient requirement' },
  { value: '12.5', label: 'High (12.5)', description: 'High nutrient requirement' },
];

// Constants
export const GOFERM_YAN_PER_GRAM = 33; // mg YAN per gram
export const FERMAIDO_EFFECTIVE_YAN = 160; // mg YAN per gram (4× factor)

export { gravityToBrix as ogToBrix };

export function calculateTOSNA30(
  batchVolumeLiters: number,
  originalGravity: number,
  yeastNutrientFactor: number
): TOSNA30Result {
  // Step 1: Convert OG to Brix
  const brix = gravityToBrix(originalGravity);

  // Step 2: Calculate YAN requirement per liter
  const yanPerLiter = brix * yeastNutrientFactor;

  // Step 3: Calculate total YAN requirement for batch
  const totalYANNeeded = yanPerLiter * batchVolumeLiters;

  // Step 4: Calculate Go-Ferm amount needed (standard pitch rate: 1g per liter)
  const goFermAmountGrams = batchVolumeLiters * 1; // 1g per liter

  // Step 5: Calculate YAN provided by Go-Ferm
  const goFermYAN = goFermAmountGrams * GOFERM_YAN_PER_GRAM;

  // Step 6: Calculate remaining YAN needed
  const yanRemaining = Math.max(0, totalYANNeeded - goFermYAN);

  // Step 7: Calculate Fermaid-O amount required
  const fermaidOTotalGrams = yanRemaining / FERMAIDO_EFFECTIVE_YAN;

  // Step 8: Split Fermaid-O into 4 equal feedings
  const fermaidOPerFeeding = fermaidOTotalGrams / 4;

  // Step 9: Create feeding schedule
  const feedingSchedule: FeedingSchedule[] = [
    { day: 1, amount_g: fermaidOPerFeeding, description: '24 hours after pitch' },
    { day: 2, amount_g: fermaidOPerFeeding, description: '48 hours after pitch' },
    { day: 3, amount_g: fermaidOPerFeeding, description: '72 hours after pitch' },
    { day: 7, amount_g: fermaidOPerFeeding, description: 'At ~1/3 sugar break (or day 7)' },
  ];

  return {
    totalYAN_mg: totalYANNeeded,
    goFermAmount_g: goFermAmountGrams,
    goFermYAN_mg: goFermYAN,
    fermaidO_total_g: fermaidOTotalGrams,
    fermaidO_per_feeding_g: fermaidOPerFeeding,
    feedingSchedule,
    brix,
    yanPerLiter,
  };
}
