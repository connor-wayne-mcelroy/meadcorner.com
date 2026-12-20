import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import type { Hydrometer } from '@/api/hydrometers';

dayjs.extend(relativeTime);

export const BRAND_LABELS: Record<Hydrometer['brand'], string> = {
  rapt_pill: 'RAPT Pill',
  tilt: 'Tilt',
  ispindel: 'iSpindel',
  custom: 'Custom stream',
};

export const STATUS_LABELS: Record<Hydrometer['status'], string> = {
  reporting: 'Reporting',
  waiting: 'Waiting for a reading',
  offline: 'Offline',
};

export function fromNow(iso: string): string {
  return dayjs(iso).fromNow();
}

// A rejection only matters if nothing good has arrived since: a stale one
// (a bench reading before brew day, say) shouldn't nag forever.
type RejectionFields = {
  lastReadingAt: string | null;
  lastRejectionAt?: string | null;
  lastRejectionReason?: string | null;
};

export function currentProblem(hydrometer: RejectionFields): string | null {
  if (!hydrometer.lastRejectionReason || !hydrometer.lastRejectionAt) return null;
  if (hydrometer.lastReadingAt && dayjs(hydrometer.lastReadingAt).isAfter(hydrometer.lastRejectionAt)) return null;
  return hydrometer.lastRejectionReason;
}

// Says when, so a device that's still reporting bad readings isn't mistaken
// for one that has gone quiet.
export function problemMessage(hydrometer: RejectionFields): string | null {
  const problem = currentProblem(hydrometer);
  if (!problem) return null;
  return `A reading ${fromNow(hydrometer.lastRejectionAt!)} wasn’t saved: ${problem}`;
}

export function formatGravityChange(change: { specificGravity: number; since: string }, latestAt: string): string {
  // Round the magnitude, then sign it only if anything is left, so a drift of
  // -0.0002 reads ±0.000 (not −0.000) and drops round the same as rises.
  const magnitude = Math.round(Math.abs(change.specificGravity) * 1000) / 1000;
  const sign = magnitude === 0 ? '±' : change.specificGravity > 0 ? '+' : '−';
  const span = dayjs(latestAt).from(change.since, true);
  return `${sign}${magnitude.toFixed(3)} over ${span}`;
}
