import { apparentAttenuation, brixToGravity, signedABV } from './measurements';
export { ABV_FACTOR, brixToGravity } from './measurements';
import { litersToGallons } from './volumeUtils';
import { decimal } from './decimal';
export const calculateABV = (og: number, fg: number): number => {
  if (og <= fg) return 0;
  return signedABV(og, fg);
};

/**
 * Calculates the attenuation of the fermentation.
 */
export const calculateAttenuation = (og: number, fg: number): number => {
  return og <= fg ? 0 : apparentAttenuation(og, fg) ?? 0;
};

export const KG_TO_LBS = 2.20462;
export const HONEY_PPG = 35;

export function gravityToBrix(sg: number) {
  return ((182.4601 * sg - 775.6821) * sg + 1262.7794) * sg - 669.5622;
}

export function sweetness(fg: number) {
  if (fg < 1.005) return 'Bone Dry';
  if (fg < 1.01) return 'Dry';
  if (fg < 1.015) return 'Off-Dry';
  if (fg < 1.02) return 'Medium-Dry';
  if (fg < 1.025) return 'Medium';
  if (fg < 1.03) return 'Medium-Sweet';
  if (fg < 1.035) return 'Sweet';
  return 'Very Sweet';
}

export function gallons(text: string, unit: 'gal' | 'L') {
  const volume = decimal(text);
  return unit === 'L' ? litersToGallons(volume) : volume;
}

export function estimateGravity(data: {
  honeyWeight: string;
  weightUnit: 'kg' | 'lbs';
  waterVolume: string;
  volumeUnit: 'L' | 'gal';
}) {
  const pounds = decimal(data.honeyWeight) * (data.weightUnit === 'kg' ? KG_TO_LBS : 1);
  const og = 1 + (pounds * HONEY_PPG) / 1000 / gallons(data.waterVolume, data.volumeUnit);
  return { og, brix: gravityToBrix(og), potentialAbv: calculateABV(og, 1) };
}

// Novotný correction and alternate ABV equation used by the refractometer tool.
function correctedFG(OG_Plato: number, current_Plato: number): number {
  return (
    1.001843 -
    0.002318474 * OG_Plato -
    0.000007775 * Math.pow(OG_Plato, 2) -
    0.000000034 * Math.pow(OG_Plato, 3) +
    0.00574 * current_Plato +
    0.00003344 * Math.pow(current_Plato, 2) +
    0.000000086 * Math.pow(current_Plato, 3)
  );
}

function calcABV(OG: number, FG: number): number {
  return ((76.08 * (OG - FG)) / (1.775 - OG)) * (FG / 0.794);
}

export function correctReading(data: {
  correctionFactor: string;
  brixWRI_OG: string;
  brixWRI_current: string;
}) {
  const factor = decimal(data.correctionFactor);
  const original = decimal(data.brixWRI_OG) / factor;
  const current = decimal(data.brixWRI_current) / factor;
  const og = brixToGravity(original);
  const fg = correctedFG(original, current);
  return { og, fg, abv: calcABV(og, fg), attenuation: apparentAttenuation(og, fg) ?? 0 };
}
