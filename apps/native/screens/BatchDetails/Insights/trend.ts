import dayjs from 'dayjs';
import { timeLabelFormat } from './hydrometer/chartData';

export type Point = { t: number; v: number };

export function trend(points: Point[], width: number, precision: number) {
  const ordered = points
    .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.v))
    .sort((a, b) => a.t - b.t);
  if (!ordered.length) return null;
  const first = ordered[0],
    last = ordered[ordered.length - 1];
  const span = last.t - first.t;
  const left = 56,
    right = width - 8;
  const x = (t: number) =>
    span === 0 ? (left + right) / 2 : left + ((t - first.t) / span) * (right - left);
  const low = ordered.reduce((a, p) => Math.min(a, p.v), first.v);
  const high = ordered.reduce((a, p) => Math.max(a, p.v), first.v);
  const range = Math.max(4 * 10 ** -precision, high - low);
  const middle = (high + low) / 2;
  const y = (v: number) => 82 - ((v - middle) / range) * 136;
  const scale = [middle + range / 2, middle, middle - range / 2];
  const format = timeLabelFormat(first.t, last.t, right - left);
  const times =
    span === 0
      ? [first.t]
      : width >= 320 && span > 120000
        ? [first.t, (first.t + last.t) / 2, last.t]
        : [first.t, last.t];
  const labels = times.map((t) => ({ t, label: dayjs(t).format(format) }));
  const path = ordered
    .map(({ t, v }, i) => (i === 0 ? 'M' : 'L') + x(t).toFixed(2) + ',' + y(v).toFixed(2))
    .join(' ');
  return { ordered, first, last, low, high, x, y, scale, left, right, labels, path };
}
