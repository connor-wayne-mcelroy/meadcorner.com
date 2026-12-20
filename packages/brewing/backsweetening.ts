import { gallonsToLiters } from './volumeUtils';
import { HONEY_PPG, KG_TO_LBS } from './gravity';
export { HONEY_PPG };
export const HONEY_DENSITY = 1.42; // g/ml

export interface BacksweeteningResult {
  honeyWeightLbs: number;
  honeyVolumeGal: number;
  newGravity: number;
  sweetness: string;
  newABV?: number;
}

export function calculateHoneyNeeded(
  batchVolumeGallons: number,
  currentGravity: number,
  desiredGravity: number
): { honeyWeightLbs: number; honeyVolumeGal: number; newGravity: number } {
  // Calculate gravity points needed
  const gravityPointsNeeded = (desiredGravity - currentGravity) * 1000;

  // Calculate honey weight needed (in pounds)
  const honeyWeightLbs = (gravityPointsNeeded * batchVolumeGallons) / HONEY_PPG;

  // Calculate honey volume (in gallons)
  const honeyVolumeGal = honeyWeightLbs / (HONEY_DENSITY * 8.34); // 8.34 lbs/gal for water

  // Calculate new gravity after addition
  const newGravity = currentGravity + (honeyWeightLbs * HONEY_PPG) / (batchVolumeGallons * 1000);

  return {
    honeyWeightLbs,
    honeyVolumeGal,
    newGravity,
  };
}

export function calculateNewABV(
  currentABV: number,
  currentVolumeGallons: number,
  honeyVolumeGallons: number
): number {
  // Calculate current ethanol amount (current ABV × current volume)
  const currentEthanolAmount = (currentABV / 100) * currentVolumeGallons;

  // Calculate new total volume (original volume + volume of honey added)
  const newTotalVolume = currentVolumeGallons + honeyVolumeGallons;

  // Calculate new ABV (ethanol amount / new total volume)
  const newABV = (currentEthanolAmount / newTotalVolume) * 100;

  return newABV;
}

export { sweetness as getSweetnessClassification } from './gravity';

export function formatHoneyWeight(weightLbs: number, isMetric: boolean): string {
  if (isMetric) {
    // Convert to kg for metric users
    const weightKg = weightLbs / KG_TO_LBS;
    return `${weightKg.toFixed(2)} kg`;
  }
  return `${weightLbs.toFixed(2)} lb`;
}

export function formatHoneyVolume(volumeGal: number, isMetric: boolean): string {
  if (isMetric) {
    const volumeL = gallonsToLiters(volumeGal); // Convert gallons to liters
    return `${volumeL.toFixed(2)} L`;
  }
  return `${volumeGal.toFixed(2)} gal`;
}
