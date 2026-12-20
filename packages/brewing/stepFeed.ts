import { calculateOrderedFeedABV } from './measurements';
import { ABV_FACTOR, KG_TO_LBS, HONEY_PPG } from './gravity';
const GALLONS_PER_POUND = 0.0836;
export function buildPlan(args: {
  startingVolumeGal: number;
  startingOg: number;
  targetAbv: number;
  numberOfSteps: number;
  weightUnit: 'lbs' | 'kg';
}) {
  const { startingVolumeGal, startingOg, targetAbv, numberOfSteps, weightUnit } = args;

  const targetEffectiveOg = 1 + targetAbv / ABV_FACTOR;
  const initialOgPoints = (startingOg - 1) * 1000;
  const initialHoneyLbs = (initialOgPoints * startingVolumeGal) / HONEY_PPG;

  // Starting volume already includes the initial honey. Only new honey
  // increases it. Solve the point-gallon balance for additional pounds.
  const targetPoints = (targetEffectiveOg - 1) * 1000;
  const added = Math.max(
    0,
    ((targetPoints - initialOgPoints) * startingVolumeGal) /
      (HONEY_PPG - targetPoints * GALLONS_PER_POUND)
  );
  const totalHoneyLbs = initialHoneyLbs + added;
  const stepHoneyLbs = added / numberOfSteps;
  const steps = [];
  const feeds = [];
  const volumeChangeGal = stepHoneyLbs * GALLONS_PER_POUND;
  let runningSg = startingOg;
  let runningVolume = startingVolumeGal;
  for (let i = 1; added > 0 && i <= numberOfSteps; i++) {
    const preSg = Math.max(1.0, runningSg - 0.03);
    const nextVolume = runningVolume + volumeChangeGal;
    const postSg =
      1 + ((preSg - 1) * runningVolume + (stepHoneyLbs * HONEY_PPG) / 1000) / nextVolume;
    feeds.push({ preFeedingSg: preSg, postFeedingSg: postSg, volumeChangeGal });
    steps.push({
      stepNumber: i,
      honeyToAdd: weightUnit === 'kg' ? stepHoneyLbs / KG_TO_LBS : stepHoneyLbs,
      weightUnitLabel: weightUnit,
      preFeedingTargetSg: preSg,
      postFeedingTargetSg: postSg,
    });
    runningSg = postSg;
    runningVolume = nextVolume;
  }

  const { abv: projectedABV } = calculateOrderedFeedABV({
    initialVolumeGal: startingVolumeGal,
    og: startingOg,
    fg: 1,
    stepFeeds: feeds,
  });

  return {
    initialHoney: weightUnit === 'kg' ? initialHoneyLbs / KG_TO_LBS : initialHoneyLbs,
    weightUnitLabel: weightUnit,
    initialOG: startingOg,
    totalHoney: weightUnit === 'kg' ? totalHoneyLbs / KG_TO_LBS : totalHoneyLbs,
    projectedABV,
    steps,
  };
}

export type StepFeedPlan = ReturnType<typeof buildPlan>;
export type StepFeedPlanRow = StepFeedPlan['steps'][number];
