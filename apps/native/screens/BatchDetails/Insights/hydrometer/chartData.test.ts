import type { BatchHydrometerAttachment } from '@/api/hydrometers';
import {
  buildSeries,
  interiorTicks,
  timeLabelFormat,
  manualTemperaturePoints,
  outageGapMs,
  segments,
  timeDomain,
  type ChartSeries,
} from './chartData';

describe('timeDomain', () => {
  const series = (gravity: { t: number; v: number | null }[]): ChartSeries => ({ id: 1, label: 'Pill', color: '#000', gravity, temperature: [] });

  it('spans empty leading and trailing buckets so outages at the edges show', () => {
    const s = series([{ t: 100, v: null }, { t: 200, v: 1.05 }, { t: 300, v: null }]);
    expect(timeDomain([s], [])).toEqual([100, 60_100]);
    const wide = series([{ t: 0, v: null }, { t: 3_600_000, v: 1.05 }, { t: 7_200_000, v: null }]);
    expect(timeDomain([wide], [])).toEqual([0, 7_200_000]);
  });

  it('includes manual readings outside the device interval', () => {
    const s = series([{ t: 5_000_000, v: 1.04 }, { t: 6_000_000, v: 1.03 }]);
    expect(timeDomain([s], [1_000_000])).toEqual([1_000_000, 6_000_000]);
  });

  it('returns null when there is nothing to place', () => {
    expect(timeDomain([], [])).toBeNull();
  });
});

describe('segments', () => {
  const HOUR = 3_600_000;

  it('connects readings across empty buckets when they are 6 hours apart (RAPT free plan)', () => {
    // Hourly buckets, a reading every 6 hours: five empty buckets between each.
    const readings: Record<number, number> = { 0: 1.05, 6: 1.047, 12: 1.044, 18: 1.041 };
    const points = Array.from({ length: 19 }, (_, i) => ({ t: i * HOUR, v: readings[i] ?? null }));
    expect(segments(points)).toEqual([[
      { t: 0, v: 1.05 }, { t: 6 * HOUR, v: 1.047 }, { t: 12 * HOUR, v: 1.044 }, { t: 18 * HOUR, v: 1.041 },
    ]]);
  });

  it('breaks the line at a real outage (more than 12 hours without a reading)', () => {
    const runs = segments([
      { t: 0, v: 1.05 }, { t: 6 * HOUR, v: 1.049 }, { t: 7 * HOUR, v: null },
      { t: 30 * HOUR, v: 1.04 }, { t: 36 * HOUR, v: 1.039 },
    ]);
    expect(runs).toEqual([
      [{ t: 0, v: 1.05 }, { t: 6 * HOUR, v: 1.049 }],
      [{ t: 30 * HOUR, v: 1.04 }, { t: 36 * HOUR, v: 1.039 }],
    ]);
  });

  it('connects neighbouring buckets wider than 12 hours (long batches) but breaks at an empty one', () => {
    const DAY = 24 * HOUR;
    const gap = outageGapMs(DAY / 1000);
    expect(gap).toBe(1.5 * DAY);
    const runs = segments([
      { t: 0, v: 1.05 }, { t: DAY, v: 1.04 }, { t: 2 * DAY, v: null }, { t: 3 * DAY, v: 1.02 },
    ], gap);
    expect(runs).toEqual([[{ t: 0, v: 1.05 }, { t: DAY, v: 1.04 }], [{ t: 3 * DAY, v: 1.02 }]]);
    expect(outageGapMs(3600)).toBe(12 * HOUR);
    expect(outageGapMs(null)).toBe(12 * HOUR);
  });

  it('keeps an isolated reading as a one-point run (drawn as a marker)', () => {
    expect(segments([{ t: 0, v: 1.05 }, { t: 20 * HOUR, v: 1.04 }, { t: 22 * HOUR, v: 1.039 }])).toEqual([
      [{ t: 0, v: 1.05 }],
      [{ t: 20 * HOUR, v: 1.04 }, { t: 22 * HOUR, v: 1.039 }],
    ]);
    expect(segments([{ t: 1, v: null }, { t: 2, v: 1.02 }, { t: 3, v: null }])).toEqual([[{ t: 2, v: 1.02 }]]);
    expect(segments([])).toEqual([]);
  });
});

describe('buildSeries', () => {
  it('converts temperature to the display unit and labels detached attachments', () => {
    const attachment = {
      id: 1,
      endedAt: '2026-10-18T00:00:00.000Z',
      hydrometer: { name: 'RAPT Pill' },
      series: [
        { bucketStart: '2026-10-17T00:00:00.000Z', specificGravity: 1.05, temperatureC: 20, readingCount: 3 },
        { bucketStart: '2026-10-17T01:00:00.000Z', specificGravity: null, temperatureC: null, readingCount: 0 },
      ],
    } as unknown as BatchHydrometerAttachment;
    const [series] = buildSeries([attachment], 'F');
    expect(series.label).toBe('RAPT Pill (detached)');
    // Keyed by attachment id, since names can repeat.
    expect(series.id).toBe(1);
    expect(series.gravity.map((p) => p.v)).toEqual([1.05, null]);
    expect(series.temperature[0].v).toBeCloseTo(68);
    expect(series.temperature[1].v).toBeNull();
  });
});

describe('manualTemperaturePoints', () => {
  it('converts each reading from the unit it was logged in, oldest first', () => {
    const points = manualTemperaturePoints([
      { date: '2026-10-12T00:00:00Z', temperature: 20, unit: 'C' },
      { date: '2026-10-11T00:00:00Z', temperature: 68, unit: 'F' },
    ], 'F');
    expect(points).toEqual([
      { t: Date.parse('2026-10-11T00:00:00Z'), v: 68 },
      { t: Date.parse('2026-10-12T00:00:00Z'), v: 68 },
    ]);
  });

  it('drops readings with unreadable dates', () => {
    expect(manualTemperaturePoints([{ date: 'not a date', temperature: 20, unit: 'C' }], 'C')).toEqual([]);
  });
});

describe('timeLabelFormat', () => {
  const at = (iso: string) => new Date(iso).getTime();

  it('shows times within one day', () => {
    expect(timeLabelFormat(at('2026-10-18T09:00:00'), at('2026-10-18T21:00:00'), 300)).toBe('h:mm A');
  });

  it('adds the weekday when labels sit less than a day apart, so dates do not repeat', () => {
    expect(timeLabelFormat(at('2026-10-18T09:00:00'), at('2026-10-19T06:00:00'), 300)).toBe('ddd h A');
  });

  it('shows dates once labels are a day or more apart', () => {
    expect(timeLabelFormat(at('2026-10-10T00:00:00'), at('2026-10-18T00:00:00'), 300)).toBe('MMM D');
  });
});

describe('interiorTicks', () => {
  it('spaces labels evenly between the ends', () => {
    expect(interiorTicks(0, 400, 300)).toEqual([100, 200, 300]);
  });

  it('uses fewer labels on narrow charts', () => {
    expect(interiorTicks(0, 300, 200)).toEqual([100, 200]);
    expect(interiorTicks(0, 300, 100)).toEqual([]);
  });
});
