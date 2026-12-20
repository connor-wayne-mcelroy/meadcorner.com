// This dependency-free entry compiles separately for the Node API.
// Expo, Vite and tests consume the same TypeScript source.
export const ABV_FACTOR = 131.25;

// Recorded readings may rise after additions. Preserve the sign for analyses.
export function signedABV(og: number, fg: number): number {
  return (og - fg) * ABV_FACTOR;
}

export function apparentAttenuation(og: number, fg: number): number | null {
  if (og <= 1) return null;
  return ((og - fg) / (og - 1)) * 100;
}

export interface GravityObservation {
  date: string;
  measuredAt?: string;
  specificGravity: number;
  isFinal?: boolean;
}

// Callers supply chronological events. A later measurement (for example,
// after backsweetening) must not move an explicitly recorded finish.
export function finalObservation<T extends GravityObservation>(series: readonly T[]): T | null {
  return series.find(point => point.isFinal) ?? series[series.length - 1] ?? null;
}

export function elapsedDays(start: GravityObservation, end: GravityObservation): number {
  return (Date.parse(end.measuredAt ?? end.date) - Date.parse(start.measuredAt ?? start.date)) / 86_400_000;
}

export function gravityPointsPerDay(startingGravity: number, fg: number, days: number) {
  return days > 0 ? ((startingGravity - fg) * 1000) / days : null;
}

export function brixToGravity(brix: number) {
  return 1 + brix / (258.6 - (brix / 258.2) * 227.1);
}

export const fToC = (f: number): number => (f - 32) * (5 / 9);
export const cToF = (c: number): number => c * (9 / 5) + 32;

export const LITERS_PER_GALLON = 3.78541;

/**
 * Converts gallons to liters
 */
export function gallonsToLiters(gallons: number): number {
  return gallons * LITERS_PER_GALLON;
}

/**
 * Converts liters to gallons
 */
export function litersToGallons(liters: number): number {
  return liters / LITERS_PER_GALLON;
}

/**
 * A volume in gallons, from a number entered in the unit with this key. The apps offer only
 * gallons and liters for volumes; no unit (older rows) has always meant gallons.
 */
export function gallonsFrom(volume: number, unitKey: string | null | undefined): number {
  return unitKey === 'liters' ? litersToGallons(volume) : volume;
}

export function fromGallons(gallons: number, unit: string | null | undefined): number {
  return unit === 'liters' ? gallonsToLiters(gallons) : gallons;
}

export interface GravityFeed {
  preFeedingSg: number;
  postFeedingSg: number;
  volumeChangeGal?: number;
}

export interface StepFedABVResult {
  abv: number;
  effectiveOG: number;
  finalVolumeGal: number;
}

// Step-fed ABV computation. Bounded by measured pre/post-feeding SGs from each
// step plus the batch's OG and FG. ABV is volume-weighted across the
// fermentation segments between events:
//   ABV = Σ (start − end) × 131.25 × (V_segment / V_final)
// When all volume_change values are zero (the typical MVP case) this collapses
// to (OG − FG + Σ bumps) × 131.25, which matches the canonical community
// formula. effectiveOG = "what OG would have given this same ABV against the
// real FG" — useful for display alongside the actual measured OG.
//
// og and fg must come from the merged gravity series, not from readings alone:
// when the most recent measurement arrived via a step feed, fg is that step's
// post-feeding SG and the trailing segment correctly contributes nothing.
export function calculateOrderedFeedABV(args: {
  initialVolumeGal: number;
  og: number;
  fg: number;
  stepFeeds: readonly GravityFeed[];
}): StepFedABVResult {
  const { initialVolumeGal, og, fg } = args;

  let runningVolume = initialVolumeGal;
  let totalAlcoholVolPoints = 0;
  let prevSg = og;

  for (const step of args.stepFeeds) {
    totalAlcoholVolPoints += (prevSg - step.preFeedingSg) * runningVolume;
    prevSg = step.postFeedingSg;
    runningVolume += step.volumeChangeGal ?? 0;
  }
  totalAlcoholVolPoints += (prevSg - fg) * runningVolume;

  const finalVolumeGal = runningVolume;
  const abv = (totalAlcoholVolPoints / finalVolumeGal) * ABV_FACTOR;
  const effectiveOG = fg + totalAlcoholVolPoints / finalVolumeGal;

  return { abv, effectiveOG, finalVolumeGal };
}
