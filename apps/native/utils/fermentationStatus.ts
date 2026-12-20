import type { FermentationStats } from '@/api/fermentationStats';

export type FermentationStatus = FermentationStats['status'];

export interface FermentationStatusDisplay {
  // Short state name for a chip: "Fermenting", "Stalled".
  label: string;
  // The number behind it, shown after the label: "−4.2 pts/day".
  detail: string | null;
  // What the state means and what to do about it, for a tooltip or a line of
  // text under the chip.
  explanation: string;
  // "Last reading 9 days ago." when the verdict rests on old data.
  staleness: string | null;
  // Key into the theme's colors.
  color: 'muted' | 'primary' | 'secondary' | 'warning' | 'success';
  // Material icon name.
  icon: string;
}

// A reading older than the three days a stall is judged over can't speak for
// what the batch is doing now, so the display says how old it is.
const STALE_AFTER_DAYS = 3;
const DAY_MS = 1000 * 60 * 60 * 24;

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

// SG drop per day as points (thousandths), to one decimal — the unit the
// Fermentation Rate figure beside it already uses. Null when it rounds to zero.
function pointsPerDay(dropPerDay: number | null): string | null {
  if (dropPerDay == null) return null;
  const points = dropPerDay * 1000;
  if (points < 0.05) return null;
  return points.toFixed(1);
}

// Turns the API's fermentation status into what the batch list and Insights
// show, mirroring apps/web/src/utils/fermentationStatus.ts. fermentationCompleted
// comes from the batch itself and is the fallback for an API that predates the
// status. The reading age is worked out
// here against now, not taken from the API, so a status that sat in the query
// cache for a week still reports its true age.
//
// Returns null when there is no status to show — an OTA that reached the device
// before the API deploy that serves the field.
export function describeFermentationStatus(
  status: FermentationStatus | null | undefined,
  fermentationCompleted: boolean,
  now: number = Date.now()
): FermentationStatusDisplay | null {
  // The status already accounts for the batch's completed flag, as of when it
  // was computed, and every change to the flag refetches it. The flag from a
  // separately cached batch can be the staler of the two — a batch reopened on
  // another device — so it only stands in when there is no status.
  const complete = status ? status.state === 'complete' : fermentationCompleted;
  if (complete) {
    return {
      label: 'Complete',
      detail: null,
      explanation: 'Fermentation is marked complete.',
      staleness: null,
      color: 'success',
      icon: 'check-circle',
    };
  }
  if (!status) return null;

  const ageMs = status.lastReadingAt != null
    ? now - new Date(status.lastReadingAt).getTime()
    : null;
  // Compared before rounding: three days and 23 hours is past the cutoff,
  // though it shows as three days.
  const staleDays = ageMs != null && ageMs > STALE_AFTER_DAYS * DAY_MS
    ? Math.floor(ageMs / DAY_MS)
    : null;
  const staleness = staleDays !== null ? `Last reading ${plural(staleDays, 'day')} ago.` : null;
  // A rate or a hold from old readings is history, not what the batch is
  // doing now, so the short label gives the reading's age in its place.
  const currentDetail = (detail: string | null) =>
    staleDays !== null ? `last reading ${plural(staleDays, 'day')} ago` : detail;
  // Old readings say what the batch was doing then, not now: advice drawn
  // from them would be about a batch that may since have moved on.
  // What they showed (the rate or hold the short label drops) stays.
  const asOfThen = (display: FermentationStatusDisplay, then: string | null): FermentationStatusDisplay =>
    staleDays === null
      ? display
      : {
          ...display,
          explanation: `The readings last showed this batch ${display.label.toLowerCase()}${then ? ` (${then})` : ''}, but they are too old to say what it is doing now. Take a fresh reading before acting on this.`,
        };
  const held = status.daysWithoutDrop ?? 0;
  const sg = status.currentSg != null ? status.currentSg.toFixed(3) : null;

  switch (status.state) {
    case 'fermenting': {
      const points = pointsPerDay(status.dropPerDay);
      return asOfThen({
        label: 'Fermenting',
        detail: currentDetail(points ? `−${points} pts/day` : null),
        explanation: `Gravity has been falling${points ? ` about ${points} points a day` : ''} over the last few days, so the yeast is working. A point is 0.001 SG.`,
        staleness,
        color: 'primary',
        icon: 'bubble-chart',
      }, points ? `−${points} pts/day` : null);
    }
    case 'slowing': {
      const points = pointsPerDay(status.dropPerDay);
      return asOfThen({
        label: 'Slowing',
        detail: currentDetail(points ? `−${points} pts/day` : null),
        explanation: 'Gravity is still falling, but by under 2 points (0.002) a day. That is normal as a batch nears its finish. Keep taking readings.',
        staleness,
        color: 'secondary',
        icon: 'trending-down',
      }, points ? `−${points} pts/day` : null);
    }
    case 'stalled':
      return asOfThen({
        label: 'Stalled',
        detail: currentDetail(`no drop in ${plural(held, 'day')}`),
        explanation: `Gravity hasn't dropped more than a point (0.001) in ${plural(held, 'day')}${sg ? ` and is still at ${sg}` : ''}. A stall is yeast stopping before the sugar runs out: check temperature, nutrients and pH. If this is the sweetness you want, mark fermentation complete.`,
        staleness,
        color: 'warning',
        icon: 'warning',
      }, `no drop in ${plural(held, 'day')}`);
    case 'stable':
      return asOfThen({
        label: 'Stable',
        detail: currentDetail(`held ${plural(held, 'day')}`),
        explanation: `Gravity has held within a point (0.001)${sg ? ` at ${sg}` : ''} for ${plural(held, 'day')}. If the next reading matches, fermentation is likely done. Mark it complete when you're happy.`,
        staleness,
        color: 'success',
        icon: 'trending-flat',
      }, `held ${plural(held, 'day')}`);
    default:
      return {
        label: 'No trend yet',
        detail: null,
        explanation: 'Log gravity readings a day to a week apart (after any step feed) to see whether this batch is fermenting, slowing or stalled.',
        staleness: null,
        color: 'muted',
        icon: 'help-outline',
      };
  }
}

// "Fermenting · −4.2 pts/day"
export function formatFermentationStatusLabel(display: FermentationStatusDisplay): string {
  return display.detail ? `${display.label} · ${display.detail}` : display.label;
}
