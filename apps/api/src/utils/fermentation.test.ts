import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  buildGravitySeries,
  getFermentationDeltas,
  hasEnoughGravityData,
  deriveOg,
  deriveFg,
  calculateABV,
  calculateAttenuation,
  calculateFermentationRate,
  calculateStepFedABV,
  calculateBatchAbv,
  getFermentationStatus,
  getLastDelta,
  getDaysSinceLastReading,
  type FermentationReading,
  type StepFeedInput,
} from './fermentation.js';

const reading = (
  date: string,
  specificGravity: number,
  isFinal = false
): FermentationReading => ({ date, specificGravity, isFinal });

const stepFeed = (
  date: string,
  preFeedingSg: number,
  postFeedingSg: number,
  volumeChangeGal?: number
): StepFeedInput => ({ date, preFeedingSg, postFeedingSg, volumeChangeGal });

describe('buildGravitySeries', () => {
  it('interleaves step feed pre/post SGs with readings chronologically', () => {
    const series = buildGravitySeries(
      [reading('2026-01-01T12:00:00.000Z', 1.1), reading('2026-01-20T12:00:00.000Z', 1.02)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(series.map(p => [p.specificGravity, p.source])).toEqual([
      [1.1, 'reading'],
      [1.05, 'step-feed-pre'],
      [1.08, 'step-feed-post'],
      [1.02, 'reading'],
    ]);
  });

  it('orders pre before post when a feed shares a timestamp with a reading', () => {
    const series = buildGravitySeries(
      [reading('2026-01-10T12:00:00.000Z', 1.06)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(series.map(p => p.source)).toEqual(['reading', 'step-feed-pre', 'step-feed-post']);
  });

  it('drops a manual reading that duplicates the post-feeding SG on the same day', () => {
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-10T18:00:00.000Z', 1.08),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(series.map(p => [p.specificGravity, p.source])).toEqual([
      [1.1, 'reading'],
      [1.05, 'step-feed-pre'],
      [1.08, 'step-feed-post'],
    ]);
  });

  it('drops a duplicate reading even when it sorts ahead of the feed', () => {
    // Same timestamp as the feed: sort order alone cannot tell that this
    // reading is the post-feed measurement, so pairing happens on the day.
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-10T12:00:00.000Z', 1.08),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(series).toHaveLength(3);
    expect(series.filter(p => p.source === 'reading')).toHaveLength(1);
  });

  it('drops a manual reading that duplicates the pre-feeding SG', () => {
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-10T09:00:00.000Z', 1.05),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(series.map(p => p.source)).toEqual(['reading', 'step-feed-pre', 'step-feed-post']);
  });

  it('carries the final-gravity flag onto the feed point it duplicates', () => {
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-10T18:00:00.000Z', 1.08, true),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    const finalPoints = series.filter(p => p.isFinal);
    expect(finalPoints).toHaveLength(1);
    expect(deriveFg(series)).toBe(1.08);

    // Retaining the reading instead would tag this measurement 'reading', and
    // the 1.050 -> 1.080 sugar bump leading into it would count as fermentation.
    expect(finalPoints[0].source).toBe('step-feed-post');
    expect(getFermentationDeltas(series).every(delta => delta <= 0)).toBe(true);
  });

  it('keeps a same-value reading taken days from the feed', () => {
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-15T12:00:00.000Z', 1.08),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(series).toHaveLength(4);
  });

  it('keeps a same-value reading taken well outside the feed window', () => {
    // 20 hours after the feed is an independent check, not the same
    // measurement logged twice — even though it falls on the same UTC day.
    const series = buildGravitySeries(
      [
        reading('2026-01-10T02:00:00.000Z', 1.1),
        reading('2026-01-10T22:00:00.000Z', 1.08),
      ],
      [stepFeed('2026-01-10T02:00:00.000Z', 1.05, 1.08)]
    );

    expect(series.filter(p => p.source === 'reading')).toHaveLength(2);
    expect(series).toHaveLength(4);
  });

  it('keeps a reading a later feed happens to return the batch to', () => {
    // Fed from 1.050 back up to the OG's own 1.100. Matching gravity is not
    // evidence of a duplicate here — the reading predates the feed, so it
    // cannot be the post-feeding measurement.
    const series = buildGravitySeries(
      [reading('2026-01-10T09:00:00.000Z', 1.1)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.1)]
    );

    expect(series.map(p => [p.specificGravity, p.source])).toEqual([
      [1.1, 'reading'],
      [1.05, 'step-feed-pre'],
      [1.1, 'step-feed-post'],
    ]);
    expect(deriveOg(series)).toBe(1.1);
    // Absorbing the OG would have left nothing but a pre/post pair, dropping
    // the batch back to "not enough data".
    expect(hasEnoughGravityData(series)).toBe(true);
  });

  it('keeps a pre-feeding match that was measured after the feed', () => {
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-10T16:00:00.000Z', 1.05),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(series.filter(p => p.source === 'reading')).toHaveLength(2);
  });

  it('pairs a feed point with only one reading', () => {
    // Two genuine hydrometer checks that happen to read the same. Only the
    // one nearest the feed is the duplicate; the other must survive.
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-10T12:30:00.000Z', 1.08),
        reading('2026-01-10T18:00:00.000Z', 1.08),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    const keptReadings = series.filter(p => p.source === 'reading');
    expect(keptReadings).toHaveLength(2);
    expect(keptReadings.map(p => p.date)).toEqual([
      '2026-01-01T12:00:00.000Z',
      '2026-01-10T18:00:00.000Z',
    ]);
  });

  it('keeps each feed intact when two share a timestamp', () => {
    const series = buildGravitySeries(
      [reading('2026-01-01T12:00:00.000Z', 1.1)],
      [
        stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08),
        stepFeed('2026-01-10T12:00:00.000Z', 1.04, 1.07),
      ]
    );

    expect(series.map(p => p.specificGravity)).toEqual([1.1, 1.05, 1.08, 1.04, 1.07]);

    // Interleaved as pre, pre, post, post, the 1.05 -> 1.04 gap between two
    // separate feeds would be counted as fermentation.
    const deltas = getFermentationDeltas(series);
    expect(deltas).toHaveLength(2);
    expect(deltas[0]).toBeCloseTo(-0.05, 10);
    expect(deltas[1]).toBeCloseTo(-0.04, 10);
  });

  it('does not pair a reading with a feed on the far side of another feed', () => {
    // Two feeds four hours apart; a 1.060 reading at 6 p.m. matches the first
    // feed's post-feeding SG and sits inside its window, but the second feed
    // came in between, so it is a measurement in its own right.
    const feeds = [
      stepFeed('2026-01-10T08:00:00.000Z', 1.05, 1.06),
      stepFeed('2026-01-10T12:00:00.000Z', 1.058, 1.065),
    ];
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-10T18:00:00.000Z', 1.06),
      ],
      feeds
    );

    expect(series.map(p => [p.specificGravity, p.source])).toEqual([
      [1.1, 'reading'],
      [1.05, 'step-feed-pre'],
      [1.06, 'step-feed-post'],
      [1.058, 'step-feed-pre'],
      [1.065, 'step-feed-post'],
      [1.06, 'reading'],
    ]);
    expect(series[2].measuredAt).toBe('2026-01-10T08:00:00.000Z');

    const { abv } = calculateBatchAbv({ series, stepFeeds: feeds, initialVolumeGal: 1, atLatestGravity: true });
    const status = getFermentationStatus(series, { fermentationCompleted: false, abv });
    expect(status.currentSg).toBe(1.06);
    expect(status.state).toBe('fermenting');
  });

  it('pairs each of a feed\'s two points with its own reading', () => {
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-10T11:50:00.000Z', 1.05),
        reading('2026-01-10T12:10:00.000Z', 1.08),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(series.map(p => p.source)).toEqual(['reading', 'step-feed-pre', 'step-feed-post']);
  });
});

describe('getFermentationDeltas', () => {
  it('skips the sugar bump from pre-feeding to post-feeding SG', () => {
    const series = buildGravitySeries(
      [reading('2026-01-01T12:00:00.000Z', 1.1), reading('2026-01-20T12:00:00.000Z', 1.02)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    const deltas = getFermentationDeltas(series);
    expect(deltas).toHaveLength(2);
    expect(deltas[0]).toBeCloseTo(-0.05, 10);
    // Measured from the post-feeding baseline, not from the pre-feeding SG.
    expect(deltas[1]).toBeCloseTo(-0.06, 10);
  });
});

describe('hasEnoughGravityData', () => {
  it('is satisfied by an OG plus a step feed, with no further reading', () => {
    const series = buildGravitySeries(
      [reading('2026-01-01T12:00:00.000Z', 1.1)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(hasEnoughGravityData(series)).toBe(true);
  });

  it('rejects a lone reading', () => {
    const series = buildGravitySeries([reading('2026-01-01T12:00:00.000Z', 1.1)], []);
    expect(hasEnoughGravityData(series)).toBe(false);
  });

  it('rejects step feeds with no reading to measure fermentation against', () => {
    const series = buildGravitySeries([], [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]);

    expect(series).toHaveLength(2);
    expect(hasEnoughGravityData(series)).toBe(false);
  });
});

describe('deriveOg / deriveFg', () => {
  it('reads FG off the post-feeding SG when that is the latest measurement', () => {
    const series = buildGravitySeries(
      [reading('2026-01-01T12:00:00.000Z', 1.1)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(deriveOg(series)).toBe(1.1);
    expect(deriveFg(series)).toBe(1.08);
  });

  it('withholds OG when the batch was never measured before its first feed', () => {
    // The pre-feeding SG is a mid-fermentation value, not a starting gravity.
    const series = buildGravitySeries(
      [reading('2026-01-20T12:00:00.000Z', 1.02)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(series[0].source).toBe('step-feed-pre');
    expect(deriveOg(series)).toBeNull();
    // The observable part of the ferment still supports trend and chart data.
    expect(hasEnoughGravityData(series)).toBe(true);
    expect(deriveFg(series)).toBe(1.02);
  });

  it('still establishes OG from a reading collapsed into a same-day first feed', () => {
    // Logging the OG and then immediately feeding records the same gravity
    // twice. Dropping the duplicate must not drop the fact that it was measured.
    const series = buildGravitySeries(
      [reading('2026-01-01T09:00:00.000Z', 1.05)],
      [stepFeed('2026-01-01T12:00:00.000Z', 1.05, 1.09)]
    );

    expect(series.map(p => p.source)).toEqual(['step-feed-pre', 'step-feed-post']);
    expect(deriveOg(series)).toBe(1.05);

    // The gravity was taken when the reading was logged, not when the feed was
    // recorded — the rate anchors its interval on this timestamp. Ordering
    // still uses the feed's own date.
    expect(series[0].measuredAt).toBe('2026-01-01T09:00:00.000Z');
    expect(series[0].date).toBe('2026-01-01T12:00:00.000Z');
  });

  it('does not let an absorbed reading sort a feed point past later readings', () => {
    // Noon feed, an independent 16:00 check, and the post-feed gravity logged
    // at 20:00. Ordering the post point by 20:00 would charge the 1.050 ->
    // 1.070 sugar bump to fermentation and skip the wrong transition.
    const series = buildGravitySeries(
      [
        reading('2026-01-10T16:00:00.000Z', 1.07),
        reading('2026-01-10T20:00:00.000Z', 1.08),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(series.map(p => p.source)).toEqual([
      'step-feed-pre',
      'step-feed-post',
      'reading',
    ]);
    expect(getFermentationDeltas(series).every(delta => delta <= 0)).toBe(true);
  });

  it('anchors the rate at when the OG was measured, not when the feed was logged', () => {
    const series = buildGravitySeries(
      [
        reading('2026-01-01T00:00:00.000Z', 1.05),
        reading('2026-01-03T00:00:00.000Z', 1.0, true),
      ],
      [stepFeed('2026-01-01T12:00:00.000Z', 1.05, 1.06)]
    );

    // Two full days from the OG reading, not the day and a half that dating
    // the pre-feeding point to the feed itself would imply.
    const rate = calculateFermentationRate({ series, startingGravity: 1.05, fg: 1.0 });
    expect(rate).toBeCloseTo(25, 6);
  });

  it('prefers a flagged final reading over the last point', () => {
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-02-01T12:00:00.000Z', 1.0, true),
      ],
      []
    );

    expect(deriveFg(series)).toBe(1.0);
  });
});

describe('calculateStepFedABV', () => {
  // The reported case: OG 1.100, one step feed 1.050 -> 1.080, no reading
  // logged on top of the feed.
  it('credits the fermentation that happened before an unfollowed step feed', () => {
    const series = buildGravitySeries(
      [reading('2026-01-01T12:00:00.000Z', 1.1)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    const result = calculateStepFedABV({
      initialVolumeGal: 5,
      og: deriveOg(series)!,
      fg: deriveFg(series)!,
      stepFeeds: [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)],
    });

    expect(result.abv).toBeCloseTo(6.5625, 4);
    expect(result.effectiveOG).toBeCloseTo(1.13, 4);
  });

  it('adds the post-feed segment once a later reading arrives', () => {
    const feeds = [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)];
    const series = buildGravitySeries(
      [reading('2026-01-01T12:00:00.000Z', 1.1), reading('2026-01-20T12:00:00.000Z', 1.02)],
      feeds
    );

    const result = calculateStepFedABV({
      initialVolumeGal: 5,
      og: deriveOg(series)!,
      fg: deriveFg(series)!,
      stepFeeds: feeds,
    });

    expect(result.abv).toBeCloseTo(14.4375, 4);
    expect(result.effectiveOG).toBeCloseTo(1.13, 4);
  });

  it('volume-weights segments when a feed adds volume', () => {
    const result = calculateStepFedABV({
      initialVolumeGal: 5,
      og: 1.1,
      fg: 1.0,
      stepFeeds: [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08, 0.5)],
    });

    expect(result.finalVolumeGal).toBeCloseTo(5.5, 10);
    expect(result.abv).toBeCloseTo(16.4659, 3);
    expect(result.effectiveOG).toBeCloseTo(1.1254545, 5);
  });

  it('matches the plain formula when there are no step feeds', () => {
    const result = calculateStepFedABV({
      initialVolumeGal: 5,
      og: 1.1,
      fg: 1.0,
      stepFeeds: [],
    });

    expect(result.abv).toBeCloseTo(calculateABV(1.1, 1.0), 10);
  });
});

describe('calculateBatchAbv', () => {
  it('counts the alcohol made before an unlogged addition in the ABV so far', () => {
    // 1.140 to 1.030 (14.4%), backsweetened to 1.060 without a step feed.
    // Measured straight from OG to the latest gravity it would read 10.5%.
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.14),
        reading('2026-01-20T12:00:00.000Z', 1.03),
        reading('2026-01-22T12:00:00.000Z', 1.06),
      ],
      []
    );

    expect(calculateBatchAbv({ series, stepFeeds: [], initialVolumeGal: 1, atLatestGravity: true }).abv)
      .toBeCloseTo(14.4375, 4);
    // The reported ABV is unchanged: it still runs from OG to FG.
    expect(calculateBatchAbv({ series, stepFeeds: [], initialVolumeGal: 1 }).abv).toBeCloseTo(10.5, 4);
  });

  it('weights an unlogged addition by the volume it went into', () => {
    // One gallon from 1.100 to 1.020, a gallon of must added at 1.060, down to
    // 1.030, then honey to 1.040 and no further. Every drop counts, each in
    // the volume it happened in: (0.080 × 1 + 0.030 × 2) / 2.
    const feeds = [stepFeed('2026-01-10T12:00:00.000Z', 1.02, 1.06, 1)];
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-20T12:00:00.000Z', 1.03),
        reading('2026-01-22T12:00:00.000Z', 1.04),
      ],
      feeds
    );

    const result = calculateBatchAbv({ series, stepFeeds: feeds, initialVolumeGal: 1, atLatestGravity: true });

    expect(result.abv).toBeCloseTo(0.07 * 131.25, 4);
    expect(result.effectiveOG).toBeCloseTo(1.11, 4);
  });
});

describe('calculateAttenuation', () => {
  it('measures a step-fed batch against its effective OG', () => {
    // Measuring 1.100 -> 1.080 directly would claim 20%, ignoring the sugar
    // the yeast worked through between the two.
    expect(calculateAttenuation(1.13, 1.08)).toBeCloseTo(38.46, 2);
  });

  it('reduces to the plain formula without step feeds', () => {
    expect(calculateAttenuation(1.1, 1.0)).toBeCloseTo(100, 10);
  });

  it('returns null for a starting gravity at or below water', () => {
    expect(calculateAttenuation(1.0, 0.998)).toBeNull();
  });
});

describe('calculateFermentationRate', () => {
  it('rates a step-fed batch by the sugar actually worked through', () => {
    const series = buildGravitySeries(
      [reading('2026-01-01T12:00:00.000Z', 1.1)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    // 50 SG points consumed across 9 days, not the 20 that a raw
    // first-to-last comparison of the series would suggest.
    const rate = calculateFermentationRate({ series, startingGravity: 1.13, fg: 1.08 });
    expect(rate).toBeCloseTo(50 / 9, 6);
  });

  it('returns null when every measurement lands on one instant', () => {
    const series = buildGravitySeries(
      [reading('2026-01-10T12:00:00.000Z', 1.06)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(calculateFermentationRate({ series, startingGravity: 1.09, fg: 1.08 })).toBeNull();
  });

  it('ends the interval at the flagged FG, not at later observations', () => {
    // A check logged a month after fermentation finished must not stretch the
    // denominator across time the yeast spent doing nothing.
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-11T12:00:00.000Z', 1.0, true),
        reading('2026-02-10T12:00:00.000Z', 1.0),
      ],
      []
    );

    expect(calculateFermentationRate({ series, startingGravity: 1.1, fg: 1.0 })).toBeCloseTo(10, 6);
  });

  it('returns null without two measurements', () => {
    const series = buildGravitySeries([reading('2026-01-01T12:00:00.000Z', 1.1)], []);
    expect(calculateFermentationRate({ series, startingGravity: 1.1, fg: 1.1 })).toBeNull();
  });
});

describe('getLastDelta', () => {
  it('reports the last fermentation delta, skipping the sugar bump', () => {
    const series = buildGravitySeries(
      [reading('2026-01-01T12:00:00.000Z', 1.1)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(getLastDelta(series)).toBeCloseTo(-0.05, 10);
  });

  it('measures the last delta from the post-feeding baseline', () => {
    const series = buildGravitySeries(
      [reading('2026-01-01T12:00:00.000Z', 1.1), reading('2026-01-20T12:00:00.000Z', 1.02)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(getLastDelta(series)).toBeCloseTo(-0.06, 10);
  });

  it('returns null for the last delta with nothing to compare', () => {
    expect(getLastDelta(buildGravitySeries([reading('2026-01-01T12:00:00.000Z', 1.1)], []))).toBeNull();
  });
});

describe('getFermentationStatus', () => {
  const status = (
    readings: FermentationReading[],
    stepFeeds: StepFeedInput[] = [],
    fermentationCompleted = false
  ) => {
    const series = buildGravitySeries(readings, stepFeeds);
    const { abv } = calculateBatchAbv({ series, stepFeeds, initialVolumeGal: 1, atLatestGravity: true });
    return getFermentationStatus(series, { fermentationCompleted, abv });
  };

  it('reports a steady drop as fermenting, with the rate over the last few days', () => {
    const result = status([
      reading('2026-01-20T12:00:00.000Z', 1.1),
      reading('2026-01-22T12:00:00.000Z', 1.08),
      reading('2026-01-25T12:00:00.000Z', 1.065),
    ]);

    expect(result.state).toBe('fermenting');
    // Measured from the 22nd, the latest reading at least three days back.
    expect(result.dropPerDay).toBeCloseTo(0.005, 10);
    expect(result.currentSg).toBe(1.065);
    expect(result.lastReadingAt).toBe('2026-01-25T12:00:00.000Z');
  });

  it('reports a drop under two points a day as slowing', () => {
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-20T12:00:00.000Z', 1.02),
      reading('2026-01-24T12:00:00.000Z', 1.016),
    ]);

    expect(result.state).toBe('slowing');
    expect(result.dropPerDay).toBeCloseTo(0.001, 10);
  });

  it('calls a high gravity that has held for three days a stall', () => {
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-10T12:00:00.000Z', 1.04),
      reading('2026-01-12T12:00:00.000Z', 1.04),
      reading('2026-01-14T12:00:00.000Z', 1.039),
    ]);

    expect(result.state).toBe('stalled');
    expect(result.daysWithoutDrop).toBe(4);
  });

  it('treats an exactly-one-point drop as no drop despite float error', () => {
    // 1.010 - 1.009 evaluates to 0.0010000000000000009 in binary floating point.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.05),
      reading('2026-01-05T12:00:00.000Z', 1.03),
      reading('2026-01-09T12:00:00.000Z', 1.03),
      reading('2026-01-13T12:00:00.000Z', 1.029),
    ]);

    expect(result.state).toBe('stalled');
  });

  it('calls a dry batch that has held stable, not stalled', () => {
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-20T12:00:00.000Z', 0.998),
      reading('2026-01-24T12:00:00.000Z', 0.998),
    ]);

    expect(result.state).toBe('stable');
    expect(result.daysWithoutDrop).toBe(4);
  });

  it('calls a sweet mead that held after reaching yeast tolerance stable', () => {
    // 1.140 to 1.030 is about 14.4% ABV: the yeast gave out by design.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.14),
      reading('2026-01-20T12:00:00.000Z', 1.03),
      reading('2026-01-25T12:00:00.000Z', 1.03),
    ]);

    expect(result.state).toBe('stable');
  });

  it('counts alcohol from before a step feed toward tolerance', () => {
    // 1.100 to 1.020 (10.5%) then fed to 1.040 and down to 1.025 (2%).
    const result = status(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-20T12:00:00.000Z', 1.025),
        reading('2026-01-25T12:00:00.000Z', 1.025),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.02, 1.04)]
    );

    expect(result.state).toBe('stable');
  });

  it('reports complete once the batch is marked complete, whatever the readings say', () => {
    const result = status(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-10T12:00:00.000Z', 1.04),
        reading('2026-01-20T12:00:00.000Z', 1.04),
      ],
      [],
      true
    );

    expect(result.state).toBe('complete');
  });

  it('does not read a step feed as a stall', () => {
    // Held at 1.009 before the feed — the old per-reading check called this
    // stalled, though the yeast has only just been given new sugar.
    const result = status(
      [
        reading('2026-01-01T12:00:00.000Z', 1.01),
        reading('2026-01-05T12:00:00.000Z', 1.009),
      ],
      [stepFeed('2026-01-09T12:00:00.000Z', 1.009, 1.06)]
    );

    expect(result.state).toBe('unknown');
  });

  it('does not read the sugar bump as a reset or a rise', () => {
    const result = status(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-12T12:00:00.000Z', 1.07),
        reading('2026-01-14T12:00:00.000Z', 1.06),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(result.state).toBe('fermenting');
    // From the post-feeding baseline of 1.080, four days back.
    expect(result.dropPerDay).toBeCloseTo(0.005, 10);
  });

  it('calls a batch that never restarted after a feed stalled', () => {
    const result = status(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-15T12:00:00.000Z', 1.08),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(result.state).toBe('stalled');
    expect(result.daysWithoutDrop).toBe(5);
  });

  it('does not mistake frequent hydrometer readings of active fermentation for a stall', () => {
    // A point every six hours is four points a day — each reading-to-reading
    // step is within the no-drop threshold, but the batch is clearly working.
    const readings: FermentationReading[] = [];
    for (let i = 0; i <= 16; i++) {
      const date = new Date(Date.UTC(2026, 0, 20, 0) + i * 6 * 60 * 60 * 1000).toISOString();
      readings.push(reading(date, Math.round((1.08 - i * 0.001) * 1000) / 1000));
    }

    const result = status(readings);

    expect(result.state).toBe('fermenting');
    expect(result.dropPerDay).toBeCloseTo(0.004, 10);
  });

  it('judges sparse manual readings over the time between them', () => {
    // A week apart with no change: one interval is enough to call it.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-10T12:00:00.000Z', 1.05),
      reading('2026-01-17T12:00:00.000Z', 1.05),
    ]);

    expect(result.state).toBe('stalled');
    expect(result.daysWithoutDrop).toBe(7);
  });

  it('withholds a verdict until gravity has held long enough', () => {
    const result = status([
      reading('2026-01-30T00:00:00.000Z', 1.1),
      reading('2026-01-31T00:00:00.000Z', 1.1),
    ]);

    expect(result.state).toBe('unknown');
  });

  it('does not pass off an average over weeks as what the batch is doing now', () => {
    // Pitched at 1.100 and next measured a month later at 1.025: the yeast
    // may have finished weeks ago, so 2.5 points a day is history, not a trend.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-31T12:00:00.000Z', 1.025),
    ]);

    expect(result.state).toBe('unknown');
    expect(result.dropPerDay).toBeNull();
  });

  it('rates recent readings that follow a long gap', () => {
    // Nothing between day 1 and day 9, so no reading is three to seven days
    // old; the pair from the last day still shows a ten-point drop.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-09T12:00:00.000Z', 1.07),
      reading('2026-01-10T12:00:00.000Z', 1.06),
    ]);

    expect(result.state).toBe('fermenting');
    expect(result.dropPerDay).toBeCloseTo(0.01, 10);
  });

  it('still rates weekly readings', () => {
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-08T12:00:00.000Z', 1.07),
      reading('2026-01-15T12:00:00.000Z', 1.05),
    ]);

    expect(result.state).toBe('fermenting');
    expect(result.dropPerDay).toBeCloseTo(0.02 / 7, 10);
  });

  it('does not extrapolate two readings an hour apart into a runaway rate', () => {
    const result = status([
      reading('2026-01-31T10:00:00.000Z', 1.1),
      reading('2026-01-31T11:00:00.000Z', 1.098),
    ]);

    expect(result.state).toBe('fermenting');
    expect(result.dropPerDay).toBeCloseTo(0.002, 10);
  });

  it('treats a rise of more than two points as an unlogged addition, not a hold', () => {
    // Honey added without logging a step feed: 1.020 back up to 1.040.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-10T12:00:00.000Z', 1.02),
      reading('2026-01-14T12:00:00.000Z', 1.04),
    ]);

    expect(result.state).toBe('unknown');
  });

  it('counts a wobble of a point or two upward as no drop', () => {
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-10T12:00:00.000Z', 1.04),
      reading('2026-01-12T12:00:00.000Z', 1.039),
      reading('2026-01-14T12:00:00.000Z', 1.041),
    ]);

    expect(result.state).toBe('stalled');
    expect(result.daysWithoutDrop).toBe(4);
  });

  it('does not let a rebound hide a drop inside the hold', () => {
    // 1.041 to 1.038 is three points of fermentation; the bounce back to
    // 1.040 on the last day must not make the four days read as a hold.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-10T12:00:00.000Z', 1.041),
      reading('2026-01-13T12:00:00.000Z', 1.038),
      reading('2026-01-14T12:00:00.000Z', 1.04),
    ]);

    expect(result.state).not.toBe('stalled');
    expect(result.daysWithoutDrop).toBeNull();
  });

  it('does not let a steady creep upward add up to a hold', () => {
    // No single rise is big enough to count as an addition, but gravity has
    // climbed six points and never held.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-10T12:00:00.000Z', 1.004),
      reading('2026-01-11T12:00:00.000Z', 1.006),
      reading('2026-01-12T12:00:00.000Z', 1.008),
      reading('2026-01-13T12:00:00.000Z', 1.01),
    ]);

    expect(result.state).toBe('unknown');
  });

  it('does not let a dip at the end hide a rise inside the hold', () => {
    // 1.008 up to 1.011 is three points; the last one-point dip back to 1.010
    // must not make the whole stretch read as a hold.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-10T12:00:00.000Z', 1.008),
      reading('2026-01-11T12:00:00.000Z', 1.01),
      reading('2026-01-12T12:00:00.000Z', 1.011),
      reading('2026-01-13T12:00:00.000Z', 1.01),
    ]);

    expect(result.state).not.toBe('stable');
    expect(result.daysWithoutDrop).toBeNull();
  });

  it('does not call a two-point rise a stable finish', () => {
    // 1.008 to 1.010 isn't a drop, but it isn't a hold within a point either.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-10T12:00:00.000Z', 1.008),
      reading('2026-01-13T12:00:00.000Z', 1.01),
    ]);

    expect(result.state).toBe('unknown');
  });

  it('measures a finish from the latest stretch held within one point', () => {
    // The early two-point rise is outside the one-point hold that follows it.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-10T12:00:00.000Z', 1.006),
      reading('2026-01-11T12:00:00.000Z', 1.008),
      reading('2026-01-14T12:00:00.000Z', 1.008),
      reading('2026-01-24T12:00:00.000Z', 1.008),
    ]);

    expect(result.state).toBe('stable');
    expect(result.daysWithoutDrop).toBe(13);
  });

  it('judges a reopened batch by its latest gravity, not an old flagged final', () => {
    // Flagged final at 1.040 (11.8%), then fermented on to 1.025 (13.8%) and
    // held there: past the yeast-tolerance line, so a finish, not a stall.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.13),
      reading('2026-01-10T12:00:00.000Z', 1.04, true),
      reading('2026-01-20T12:00:00.000Z', 1.025),
      reading('2026-01-25T12:00:00.000Z', 1.025),
    ]);

    expect(result.state).toBe('stable');
  });

  it('reads what followed a feed in the order it was measured', () => {
    // Feed at noon; a standalone 1.061 at 3 p.m.; the 1.065 post-feeding
    // gravity, read at 6 p.m., absorbed into the feed point. The latest
    // gravity is the 6 p.m. one, and three hours of data is no trend.
    const result = status(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-10T15:00:00.000Z', 1.061),
        reading('2026-01-10T18:00:00.000Z', 1.065),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.065)]
    );

    expect(result.currentSg).toBe(1.065);
    expect(result.lastReadingAt).toBe('2026-01-10T18:00:00.000Z');
    expect(result.state).toBe('unknown');
  });

  it('checks for unlogged additions after a feed in the order they were measured', () => {
    // Feed at noon; the 1.065 post-feeding gravity, read at 6 p.m., absorbed
    // into the feed point; a standalone 1.068 at 3 p.m. Measured in order that
    // is a three-point drop to 1.065, not a rise to 1.068.
    const result = status(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-10T15:00:00.000Z', 1.068),
        reading('2026-01-10T18:00:00.000Z', 1.065),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.065)]
    );

    expect(result.currentSg).toBe(1.065);
    expect(result.lastReadingAt).toBe('2026-01-10T18:00:00.000Z');
    expect(result.state).toBe('fermenting');
    // Three points over three hours, with the window stretched to a day.
    expect(result.dropPerDay).toBeCloseTo(0.003, 10);
  });

  it('counts alcohol from before an unlogged addition toward tolerance', () => {
    // 1.140 to 1.030 (14.4%), backsweetened to 1.060 and held there.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.14),
      reading('2026-01-20T12:00:00.000Z', 1.03),
      reading('2026-01-22T12:00:00.000Z', 1.06),
      reading('2026-01-26T12:00:00.000Z', 1.06),
    ]);

    expect(result.state).toBe('stable');
    expect(result.daysWithoutDrop).toBe(4);
  });

  it('still calls a hold after an unlogged addition a stall short of tolerance', () => {
    // 1.100 to 1.060 (5.3%), honey to 1.080, and nothing since.
    const result = status([
      reading('2026-01-01T12:00:00.000Z', 1.1),
      reading('2026-01-10T12:00:00.000Z', 1.06),
      reading('2026-01-12T12:00:00.000Z', 1.08),
      reading('2026-01-16T12:00:00.000Z', 1.08),
    ]);

    expect(result.state).toBe('stalled');
  });

  it('reports no rate from two readings logged at the same instant', () => {
    const result = status([
      reading('2026-01-20T12:00:00.000Z', 1.08),
      reading('2026-01-20T12:00:00.000Z', 1.06),
    ]);

    expect(result.state).toBe('unknown');
  });

  it('judges a diluting step feed by the volume-weighted ABV', () => {
    // 1.100 to 1.020 in one gallon, a gallon of must added at 1.060, then
    // held at 1.045. Unweighted drops would claim 12.5%; the liquid is ~7%.
    const result = status(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-20T12:00:00.000Z', 1.045),
        reading('2026-01-25T12:00:00.000Z', 1.045),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.02, 1.06, 1)]
    );

    expect(result.state).toBe('stalled');
  });

  it('cannot call a high hold stable without a measured OG to work out ABV from', () => {
    // The series opens on a pre-feeding SG, so the true starting gravity is
    // unknown and only the gravity itself can say the batch looks finished.
    const result = status(
      [
        reading('2026-01-20T12:00:00.000Z', 1.03),
        reading('2026-01-25T12:00:00.000Z', 1.03),
      ],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.02, 1.05)]
    );

    expect(result.state).toBe('stalled');
  });

  it('is unknown with a lone reading or none at all', () => {
    expect(status([reading('2026-01-01T12:00:00.000Z', 1.1)]).state).toBe('unknown');
    expect(status([]).state).toBe('unknown');
    expect(status([]).lastReadingAt).toBeNull();
  });
});

describe('getDaysSinceLastReading', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts a step feed as checking in on the batch', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-13T12:00:00.000Z'));

    const series = buildGravitySeries(
      [reading('2026-01-01T12:00:00.000Z', 1.1)],
      [stepFeed('2026-01-10T12:00:00.000Z', 1.05, 1.08)]
    );

    expect(getDaysSinceLastReading(series)).toBe(3);
  });

  it('ages an absorbed reading from when it was taken, not when the feed was', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-13T12:00:00.000Z'));

    // Feed logged at 23:00 on the 9th, its post-feed gravity read at 02:00 the
    // next morning. Ageing from the feed's date would report a day too many.
    const series = buildGravitySeries(
      [
        reading('2026-01-01T12:00:00.000Z', 1.1),
        reading('2026-01-10T02:00:00.000Z', 1.08),
      ],
      [stepFeed('2026-01-09T23:00:00.000Z', 1.05, 1.08)]
    );

    expect(series[series.length - 1].source).toBe('step-feed-post');
    expect(getDaysSinceLastReading(series)).toBe(4);
  });

  it('returns null with no observations at all', () => {
    expect(getDaysSinceLastReading([])).toBeNull();
  });
});
