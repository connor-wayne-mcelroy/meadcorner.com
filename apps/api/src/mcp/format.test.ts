import { describe, expect, it } from 'vitest';
import { ToolInputError, compact, compactForBatch, fromGallons, toApiDate, toGallons } from './format.js';

describe('toApiDate', () => {
  it('puts a calendar date at noon UTC, so no timezone shows it as another day', () => {
    expect(toApiDate('2026-12-10')).toBe('2026-12-10T12:00:00.000Z');
  });

  it('normalizes a date-time with an offset to UTC', () => {
    expect(toApiDate('2026-12-10T08:30:00-05:00')).toBe('2026-12-10T13:30:00.000Z');
  });

  it('defaults to now', () => {
    const before = Date.now();
    const value = Date.parse(toApiDate(undefined));
    expect(value).toBeGreaterThanOrEqual(before);
    expect(value).toBeLessThanOrEqual(Date.now());
  });

  it('rejects impossible calendar dates instead of rolling them over', () => {
    expect(() => toApiDate('2026-02-30')).toThrow(ToolInputError);
    expect(() => toApiDate('2026-02-30T10:00:00Z')).toThrow(ToolInputError);
    // No offset: it would be read in the server's zone, not the user's.
    expect(() => toApiDate('2026-02-03T09:30:00')).toThrow(ToolInputError);
    expect(toApiDate('2028-02-29')).toBe('2028-02-29T12:00:00.000Z');
    expect(() => toApiDate('2026-2-30')).toThrow(ToolInputError);
    expect(() => toApiDate('Feb 3 2026')).toThrow(ToolInputError);
    expect(toApiDate('2026-02-03T09:30:00+13:00')).toBe('2026-02-02T20:30:00.000Z');
  });

  it('rejects text that is not a date, in words the model can act on', () => {
    expect(() => toApiDate('last tuesday', 'date')).toThrow(ToolInputError);
    expect(() => toApiDate('last tuesday', 'date')).toThrow(/YYYY-MM-DD/);
  });
});

describe('volume', () => {
  it('stores liters as gallons and shows them back', () => {
    expect(toGallons(3.78541, 'liters')).toBeCloseTo(1);
    expect(toGallons(5, 'gallons')).toBe(5);
    expect(fromGallons(1, 'liters')).toBeCloseTo(3.78541);
    expect(fromGallons(1, null)).toBe(1);
  });
});

describe('compact', () => {
  it('drops noise fields and empty values, keeping ids', () => {
    expect(
      compact([{ id: 1, batchId: 2, userId: 'u', createdAt: 'x', notes: null, title: '', content: 'Degassed', readingDate: 'd', nested: { updatedAt: 'y', value: 0 } }])
    ).toEqual([{ id: 1, batchId: 2, content: 'Degassed', nested: { value: 0 } }]);
  });

  it('drops batchId only from results about one batch', () => {
    expect(compactForBatch([{ id: 1, batchId: 2, userId: 'u', content: 'Degassed' }])).toEqual([{ id: 1, content: 'Degassed' }]);
    expect(compact({ currentAttachment: { batchId: 7, batchName: 'Cyser' } })).toEqual({ currentAttachment: { batchId: 7, batchName: 'Cyser' } });
  });
});
