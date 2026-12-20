import { describe, expect, it } from 'vitest';
import { gallonsFrom } from './volume.js';

describe('gallonsFrom', () => {
  it('converts liters and leaves gallons, or no unit, alone', () => {
    expect(gallonsFrom(3.78541, 'liters')).toBeCloseTo(1, 10);
    expect(gallonsFrom(2, 'gallons')).toBe(2);
    expect(gallonsFrom(2, null)).toBe(2);
  });
});
