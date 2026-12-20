import { z } from 'zod';
import { decimal } from './decimal';

export const positiveDecimal = z
  .string()
  .refine(
    (text) => Number.isFinite(decimal(text)) && decimal(text) > 0,
    'Enter a number greater than zero.'
  );
export const gravity = positiveDecimal.refine(
  (text) => decimal(text) < 2,
  'Enter gravity as a decimal, such as 1.090.'
);
export const brix = z
  .string()
  .refine(
    (text) => decimal(text) >= 0 && decimal(text) <= 100,
    'Enter a reading from 0 to 100 °Bx.'
  );

export const abvCalculatorSchema = z
  .object({ og: gravity, fg: gravity })
  .refine(({ og, fg }) => !(decimal(fg) > decimal(og)), {
    path: ['fg'],
    message: 'Final gravity must be at or below original gravity.',
  });
export const abvCalculatorDefaults = { og: '', fg: '' };
export type ABVCalculatorData = z.infer<typeof abvCalculatorSchema>;

export const refractometerCorrectionSchema = z
  .object({
    brixWRI_OG: brix.refine((text) => decimal(text) > 0, 'Enter a positive starting reading.'),
    brixWRI_current: brix,
    correctionFactor: z
      .string()
      .refine(
        (text) => decimal(text) >= 1 && decimal(text) <= 1.1,
        'Use a factor from 1.00 to 1.10.'
      ),
  })
  .refine((data) => !(decimal(data.brixWRI_current) > decimal(data.brixWRI_OG)), {
    path: ['brixWRI_current'],
    message: 'Current reading cannot exceed the starting reading.',
  });
export const refractometerCorrectionDefaults = {
  brixWRI_OG: '',
  brixWRI_current: '',
  correctionFactor: '1.01',
};
export type RefractometerCorrectionData = z.infer<typeof refractometerCorrectionSchema>;
