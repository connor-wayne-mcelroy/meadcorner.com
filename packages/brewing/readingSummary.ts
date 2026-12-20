import { calculateABV, calculateAttenuation } from './gravity';
import { elapsedDays, finalObservation, gravityPointsPerDay, type GravityObservation } from './measurements';

// Use the actual observation times for measured finishes. For batches marked
// complete manually without a final reading, use the recorded batch dates.
export function daysToFinalGravity(
  series: readonly GravityObservation[],
  startDate: string,
  completedAt?: string | null
) {
  const finish = finalObservation(series);
  const days = finish?.isFinal && series.length > 1
    ? elapsedDays(series[0], finish)
    : completedAt ? (Date.parse(completedAt) - Date.parse(startDate)) / 86_400_000 : null;
  return days !== null && days >= 0 ? Math.floor(days) : null;
}

// For public pages and older API responses that only have readings. Recorded
// step-fed batches need the server's merged gravity series and volume history.
export function summarizeReadings(readings: readonly GravityObservation[]) {
  const sorted = [...readings].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const start = sorted[0];
  const end = finalObservation(sorted);
  if (!start || !end) return null;

  const og = start.specificGravity;
  const fg = end.specificGravity;
  const days = elapsedDays(start, end);
  return {
    og,
    fg,
    abv: sorted.length > 1 ? calculateABV(og, fg) : null,
    attenuation: sorted.length > 1 && og > 1 ? calculateAttenuation(og, fg) : null,
    fermentationRate: gravityPointsPerDay(og, fg, days),
  };
}
