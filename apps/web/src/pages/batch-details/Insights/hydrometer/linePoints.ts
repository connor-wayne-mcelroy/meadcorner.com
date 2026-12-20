// A gap longer than this between readings is an outage and breaks the line.
// Matches the API's "offline" threshold. Empty buckets alone don't break it:
// RAPT's free plan reports every 6 hours, so most buckets between readings
// are empty even when the device is fine.
export const OUTAGE_GAP_MS = 12 * 60 * 60 * 1000;

// For long batches the API's buckets can be wider than 12 hours, which would
// make even neighbouring buckets look like an outage. Neighbours are one
// bucket apart, so allow up to 1.5 buckets; an empty bucket still breaks.
export function outageGapMs(bucketSeconds: number | null | undefined): number {
  return Math.max(OUTAGE_GAP_MS, (bucketSeconds ?? 0) * 1000 * 1.5);
}

export type LinePoint = { x: string; y: number | null };

// The x-axis spans every bucket the API returned (empty ones included, so an
// outage at the start or end of an attachment shows as empty time) and every
// manual reading. toLinePoints drops empty buckets, so Chart.js can't infer
// this itself.
export function timeBounds(
  bucketStarts: string[],
  manualDates: string[],
): { min: number; max: number } | null {
  const times = [...bucketStarts, ...manualDates].map((d) => Date.parse(d)).filter(Number.isFinite);
  if (times.length === 0) return null;
  return { min: Math.min(...times), max: Math.max(...times) };
}

// Drops empty buckets and inserts a single null (a line break, with
// spanGaps off) only where consecutive readings are further apart than
// `maxGapMs`.
export function toLinePoints(
  buckets: { bucketStart: string; value: number | null }[],
  maxGapMs: number = OUTAGE_GAP_MS,
): LinePoint[] {
  const points: LinePoint[] = [];
  let previous: number | null = null;
  for (const bucket of buckets) {
    if (bucket.value === null) continue;
    const t = Date.parse(bucket.bucketStart);
    if (previous !== null && t - previous > maxGapMs) {
      points.push({ x: new Date((previous + t) / 2).toISOString(), y: null });
    }
    points.push({ x: bucket.bucketStart, y: bucket.value });
    previous = t;
  }
  return points;
}
