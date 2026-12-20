/** A tool argument the model can fix, phrased for it. */
export class ToolInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ToolInputError';
  }
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
// What the tools document: YYYY-MM-DD, or an ISO 8601 date-time with Z or an offset. A
// date-time without one would be read in the server's zone, not the user's, so it's refused.
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:?\d{2})$/i;
const LEADING_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

/** JavaScript rolls impossible dates over (Feb 30 becomes Mar 2); catch them instead. */
function isRealCalendarDate(text: string): boolean {
  const match = LEADING_DATE.exec(text);
  if (!match) return true;
  const [year, month, day] = match.slice(1).map(Number);
  const probe = new Date(Date.UTC(year, month - 1, day));
  return probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day;
}

/**
 * The ISO timestamp the API wants (UTC, `Z`), from what a model is likely to send: nothing
 * (now), a calendar date, or a date-time with any offset. A bare date becomes noon UTC, so
 * it shows as the same calendar day in every timezone the apps render it in.
 */
export function toApiDate(value: string | undefined, field = 'date'): string {
  if (value === undefined || value.trim() === '') return new Date().toISOString();
  const text = value.trim();
  const date = DATE_ONLY.test(text) ? new Date(`${text}T12:00:00.000Z`) : new Date(text);
  const wellFormed = DATE_ONLY.test(text) || ISO_DATE_TIME.test(text);
  if (!wellFormed || Number.isNaN(date.getTime()) || !isRealCalendarDate(text)) {
    throw new ToolInputError(`${field} "${value}" is not a date. Use YYYY-MM-DD, or an ISO 8601 date-time with Z or the user's UTC offset (2026-03-01T18:30:00-05:00).`);
  }
  return date.toISOString();
}

export { LITERS_PER_GALLON, gallonsFrom as toGallons, fromGallons } from '../utils/volume.js';

export type VolumeUnitKey = 'gallons' | 'liters';

export function round(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

/** Fields no answer needs: owner ids, bookkeeping timestamps and backwards-compatibility aliases. */
const NOISE: ReadonlySet<string> = new Set(['userId', 'createdAt', 'updatedAt', 'readingDate', 'addedAt']);
/** In a result about one batch, every entry's batchId repeats the batch the model asked for. */
const ONE_BATCH_NOISE: ReadonlySet<string> = new Set([...NOISE, 'batchId']);

/**
 * Drops noise fields and empty values, recursively, so a tool result spends the model's
 * context on the brewing data. Ids stay: tools that edit or delete need them.
 */
export function compact(value: unknown, drop: ReadonlySet<string> = NOISE): unknown {
  if (Array.isArray(value)) return value.map(item => compact(item, drop));
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [key, field] of Object.entries(value)) {
      if (drop.has(key) || field === null || field === undefined || field === '') continue;
      out[key] = compact(field, drop);
    }
    return out;
  }
  return value;
}

/** compact() for a result about one batch: batchId goes too. Results spanning batches keep it. */
export function compactForBatch(value: unknown): unknown {
  return compact(value, ONE_BATCH_NOISE);
}
