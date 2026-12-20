import { describe, expect, it, vi } from 'vitest';

vi.mock('../../services/hydrometers/queries.js', () => ({
  DEFAULT_MAX_POINTS: 500,
  getBatchHydrometerJournal: vi.fn(),
  getBatchHydrometerReadings: vi.fn(),
}));

const { parseBatchId } = await import('./hydrometerReadings.js');

describe('parseBatchId', () => {
  it('accepts positive integers in the integer column range', () => {
    expect(parseBatchId('1')).toBe(1);
    expect(parseBatchId('2147483647')).toBe(2147483647);
  });

  it.each(['12abc', '0', '-1', '1.5', '1e3', '012', '2147483648', '99999999999', '', ' 1'])('rejects %j', (raw) => {
    expect(parseBatchId(raw)).toBeNull();
  });
});
