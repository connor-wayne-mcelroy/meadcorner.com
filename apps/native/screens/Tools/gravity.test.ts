import { tosna30CalculatorSchema } from './TOSNA30Calculator/constants';
import { decimal } from '@/utils/decimal';
import { abvCalculatorSchema } from '@/schemas/abvCalculator';
import { stepFeedCalculatorSchema } from '@/schemas/stepFeedCalculator';
import { brixCalculatorSchema } from '@/schemas/brixCalculator';
import { refractometerCorrectionSchema } from '@/schemas/refractometerCorrection';
import {
  gravityToBrix,
  brixToGravity,
  estimateGravity,
  correctReading,
  sweetness,
} from './gravity';
import { buildPlan } from './stepFeed';

it.each(['1.090', ' 1,090 '])('parses %s without losing precision', (text) =>
  expect(decimal(text)).toBe(1.09)
);
it.each(['1,09.0', '1.00x', '1e3', 'Infinity', '', ' ', '-', '1..0'])(
  'rejects malformed input %s',
  (text) => expect(decimal(text)).toBeNaN()
);
it('checks the reading order after decimal conversion', () => {
  expect(abvCalculatorSchema.safeParse({ og: '1,09', fg: '1.01' }).success).toBe(true);
  expect(abvCalculatorSchema.safeParse({ og: '1,09', fg: '1.10' }).success).toBe(false);
  expect(sweetness(1.01)).toBe('Off-Dry');
});
it('allows a zero Brix reading but not a zero gravity', () => {
  expect(brixCalculatorSchema.safeParse({ from: 'brix', reading: '0' }).success).toBe(true);
  expect(brixCalculatorSchema.safeParse({ from: 'sg', reading: '0' }).success).toBe(false);
  expect(brixToGravity(0)).toBe(1);
  expect(brixToGravity(gravityToBrix(1.09))).toBeCloseTo(1.09, 3);
});
it('gives the same estimate in metric and imperial units', () => {
  const imperial = estimateGravity({
    honeyWeight: '3',
    waterVolume: '1',
    weightUnit: 'lbs',
    volumeUnit: 'gal',
  });
  const metric = estimateGravity({
    honeyWeight: '1,36078',
    waterVolume: '3,78541',
    weightUnit: 'kg',
    volumeUnit: 'L',
  });
  expect(imperial.og).toBeCloseTo(1.105);
  expect(metric.og).toBeCloseTo(imperial.og, 5);
  expect(metric.potentialAbv).toBeCloseTo(13.78, 2);
  expect(metric.brix).toBeCloseTo(gravityToBrix(imperial.og), 3);
});
it('validates the correction factor and applies comma decimals', () => {
  const values = { brixWRI_OG: '21,5', brixWRI_current: '10', correctionFactor: '1,01' };
  expect(correctReading(values)).toEqual(
    correctReading({ ...values, brixWRI_OG: '21.5', correctionFactor: '1.01' })
  );
  expect(
    refractometerCorrectionSchema.safeParse({ ...values, correctionFactor: '1,5' }).success
  ).toBe(false);
});
it('rejects partial steps and gives each planned feed a weight', () => {
  expect(
    stepFeedCalculatorSchema.safeParse({
      startingVolume: '1',
      startingOg: '1.09',
      targetAbv: '14',
      numberOfSteps: '2.5',
      weightUnit: 'lbs',
      volumeUnit: 'gal',
    }).success
  ).toBe(false);
  const plan = buildPlan({
    startingVolumeGal: 1,
    startingOg: 1.09,
    targetAbv: 14,
    numberOfSteps: 3,
    weightUnit: 'lbs',
  });
  expect(plan.steps).toHaveLength(3);
  expect(plan.projectedABV).toBeCloseTo(14, 6);
  expect((plan.totalHoney * 35) / (1 + (plan.totalHoney - plan.initialHoney) * 0.0836)).toBeCloseTo(
    (14 / 131.25) * 1000,
    6
  );
  expect(plan.steps.reduce((sum, step) => sum + step.honeyToAdd, plan.initialHoney)).toBeCloseTo(
    plan.totalHoney
  );
});

it('does not plan negative or unnecessary feeds', () => {
  const plan = buildPlan({
    startingVolumeGal: 3,
    startingOg: 1.1,
    targetAbv: 10,
    numberOfSteps: 2,
    weightUnit: 'kg',
  });
  expect(plan.steps).toEqual([]);
  expect(plan.totalHoney).toBe(plan.initialHoney);
  expect(plan.projectedABV).toBeCloseTo(13.125);
});

it('rejects incomplete gravity readings', () => {
  expect(
    tosna30CalculatorSchema.safeParse({
      batchVolume: '2',
      originalGravity: '1,09x',
      yeastNutrientFactor: '9',
    }).success
  ).toBe(false);
});
