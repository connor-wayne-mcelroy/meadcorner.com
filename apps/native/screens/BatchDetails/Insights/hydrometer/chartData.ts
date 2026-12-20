import type { BatchHydrometerAttachment } from '@/api/hydrometers';
import type { TemperatureUnit } from '@/schemas/temperatureReadings';
import { convertTemp } from '@/utils/temperature';
import dayjs from 'dayjs';

export const DEVICE_COLORS = ['#F5A623', '#7B61FF', '#26A69A', '#EF5350'];

export type Pt = { t: number; v: number | null };
// `id` is the attachment id: names can repeat ("RAPT Pill" is the default),
// so it's what React keys must use.
export type ChartSeries = { id: number; label: string; color: string; gravity: Pt[]; temperature: Pt[] };

export function buildSeries(attachments: BatchHydrometerAttachment[], unit: TemperatureUnit): ChartSeries[] {
  return attachments.map((attachment, index) => ({
    id: attachment.id,
    label: `${attachment.hydrometer.name}${attachment.endedAt ? ' (detached)' : ''}`,
    color: DEVICE_COLORS[index % DEVICE_COLORS.length],
    gravity: attachment.series.map((p) => ({ t: Date.parse(p.bucketStart), v: p.specificGravity })),
    temperature: attachment.series.map((p) => ({
      t: Date.parse(p.bucketStart),
      v: p.temperatureC === null ? null : convertTemp(p.temperatureC, 'C', unit),
    })),
  }));
}

// A temperature logged in the Journal. Each keeps the unit it was entered in.
export type ManualTemperature = { date: string; temperature: number; unit: TemperatureUnit };

export function manualTemperaturePoints(readings: ManualTemperature[], unit: TemperatureUnit): { t: number; v: number }[] {
  return readings
    .map((r) => ({ t: Date.parse(r.date), v: convertTemp(r.temperature, r.unit, unit) }))
    .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.v))
    .sort((a, b) => a.t - b.t);
}

// Evenly spaced times strictly inside the axis, for date labels between the
// two ends. Fewer on narrow charts so the labels don't collide.
export function interiorTicks(tMin: number, tMax: number, plotWidth: number): number[] {
  const count = tickCount(plotWidth);
  return Array.from({ length: count }, (_, i) => tMin + ((i + 1) / (count + 1)) * (tMax - tMin));
}

function tickCount(plotWidth: number): number {
  return plotWidth >= 280 ? 3 : plotWidth >= 180 ? 2 : plotWidth >= 120 ? 1 : 0;
}

// The dayjs format for the time-axis labels. Dates alone repeat when labels
// sit less than a day apart (a day-old batch shows "Oct 18, Oct 18, Oct 19"),
// so those get a weekday and hour instead.
export function timeLabelFormat(tMin: number, tMax: number, plotWidth: number): string {
  if (dayjs(tMin).isSame(tMax, 'day')) return 'h:mm A';
  const spacing = (tMax - tMin) / (tickCount(plotWidth) + 1);
  return spacing < 24 * 60 * 60 * 1000 ? 'ddd h A' : 'MMM D';
}

// The x-axis spans every bucket an attachment covers (including empty ones,
// so an outage at the start or end still shows as a gap) and every manual
// reading (so a starting gravity taken before the device was connected
// stays on the chart). Null when there's nothing to place.
export function timeDomain(series: ChartSeries[], manualTimes: number[]): [number, number] | null {
  const times = [...series.flatMap((s) => s.gravity.map((p) => p.t)), ...manualTimes].filter(Number.isFinite);
  if (times.length === 0) return null;
  const min = Math.min(...times);
  const max = Math.max(...times);
  return [min, Math.max(max, min + 60_000)];
}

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

// Splits a series into runs drawn as separate lines, breaking only where
// consecutive readings are more than `maxGapMs` apart. Runs of one point are
// drawn as markers.
export function segments(points: Pt[], maxGapMs: number = OUTAGE_GAP_MS): { t: number; v: number }[][] {
  const runs: { t: number; v: number }[][] = [];
  let current: { t: number; v: number }[] = [];
  for (const p of points) {
    if (p.v === null) continue;
    const previous = current[current.length - 1];
    if (previous && p.t - previous.t > maxGapMs) {
      runs.push(current);
      current = [];
    }
    current.push({ t: p.t, v: p.v });
  }
  if (current.length) runs.push(current);
  return runs;
}
