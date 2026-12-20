import { describe, expect, it } from 'vitest';
import { daysToFinalGravity, summarizeReadings } from '@meadcorner/brewing/readingSummary';
import { apparentAttenuation, signedABV } from '@meadcorner/brewing/measurements';
import { calculateABV, calculateAttenuation } from '@meadcorner/brewing/gravity';

describe('reading summaries', () => {
  const start = { date: '2026-01-01T00:00:00Z', specificGravity: 1.1 };
  it('uses the same flagged finish for ABV, attenuation and elapsed time', () => {
    const finish = {
      date: '2026-01-03T00:00:00Z',
      measuredAt: '2026-01-02T12:00:00Z',
      specificGravity: 1.01,
      isFinal: true,
    };
    const later = { date: '2026-01-04T00:00:00Z', specificGravity: 1.03, isFinal: true };
    const summary = summarizeReadings([later, start, finish]);
    expect(summary?.fg).toBe(1.01);
    expect(summary?.abv).toBeCloseTo(11.8125);
    expect(summary?.attenuation).toBeCloseTo(90);
    expect(summary?.fermentationRate).toBeCloseTo(60);
    expect(daysToFinalGravity([start, finish, later], start.date, later.date)).toBe(1);
    expect(daysToFinalGravity([start], start.date, later.date)).toBe(3);
    expect(daysToFinalGravity([start], start.date)).toBeNull();
  });

  it('withholds unknown values and avoids dividing by zero', () => {
    expect(summarizeReadings([])).toBeNull();
    expect(summarizeReadings([start])?.abv).toBeNull();
    expect(summarizeReadings([start, start])?.fermentationRate).toBeNull();
    expect(apparentAttenuation(1, 0.99)).toBeNull();
  });

  it('preserves signed readings for the API and clamps calculator estimates', () => {
    expect(signedABV(1.1, 1.11)).toBeCloseTo(-1.3125);
    expect(apparentAttenuation(1.1, 1.11)).toBeCloseTo(-10);
    expect(calculateABV(1.1, 1.11)).toBe(0);
    expect(calculateAttenuation(1.1, 1.11)).toBe(0);
  });
});
