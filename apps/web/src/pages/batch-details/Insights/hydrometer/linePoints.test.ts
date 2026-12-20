import { describe, it, expect } from 'vitest';
import { outageGapMs, timeBounds, toLinePoints } from './linePoints';

const HOUR = 3_600_000;
const at = (h: number) => new Date(Date.UTC(2026, 9, 18) + h * HOUR).toISOString();

describe('toLinePoints', () => {
  it('connects readings 6 hours apart across empty hourly buckets (RAPT free plan)', () => {
    const readings: Record<number, number> = { 0: 1.05, 6: 1.047, 12: 1.044 };
    const buckets = Array.from({ length: 13 }, (_, h) => ({ bucketStart: at(h), value: readings[h] ?? null }));
    expect(toLinePoints(buckets)).toEqual([
      { x: at(0), y: 1.05 },
      { x: at(6), y: 1.047 },
      { x: at(12), y: 1.044 },
    ]);
  });

  it('inserts one break at a real outage (more than 12 hours without a reading)', () => {
    const points = toLinePoints([
      { bucketStart: at(0), value: 1.05 },
      { bucketStart: at(1), value: null },
      { bucketStart: at(30), value: 1.04 },
    ]);
    expect(points).toEqual([
      { x: at(0), y: 1.05 },
      { x: at(15), y: null },
      { x: at(30), y: 1.04 },
    ]);
  });

  it('connects neighbouring buckets wider than 12 hours (long batches) but breaks at an empty one', () => {
    const DAY = 24;
    const gap = outageGapMs(DAY * 3600);
    expect(gap).toBe(1.5 * DAY * HOUR);
    expect(toLinePoints([
      { bucketStart: at(0), value: 1.05 },
      { bucketStart: at(DAY), value: 1.04 },
      { bucketStart: at(2 * DAY), value: null },
      { bucketStart: at(3 * DAY), value: 1.02 },
    ], gap)).toEqual([
      { x: at(0), y: 1.05 },
      { x: at(DAY), y: 1.04 },
      { x: at(2 * DAY), y: null },
      { x: at(3 * DAY), y: 1.02 },
    ]);
    expect(outageGapMs(3600)).toBe(12 * HOUR);
    expect(outageGapMs(null)).toBe(12 * HOUR);
  });

  it('keeps empty edge buckets and manual readings in the axis bounds', () => {
    // Attached at hour 0, first reading at hour 5, still attached at hour 20.
    expect(timeBounds([at(0), at(5), at(20)], [])).toEqual({ min: Date.parse(at(0)), max: Date.parse(at(20)) });
    // A starting gravity taken before the device was connected.
    expect(timeBounds([at(10), at(20)], [at(-48)])).toEqual({ min: Date.parse(at(-48)), max: Date.parse(at(20)) });
    expect(timeBounds([], [])).toBeNull();
  });

  it('returns nothing for a series with no readings', () => {
    expect(toLinePoints([{ bucketStart: at(0), value: null }])).toEqual([]);
  });
});
