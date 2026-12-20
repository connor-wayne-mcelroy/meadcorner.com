import { describe, it, expect } from 'vitest';
import { formatVolumeDisplay, gallonsToLiters, litersToGallons } from './volumeUtils';
import type { Unit } from '../api/units';

const liters: Unit = {
  id: 2,
  key: 'liters',
  name: 'Liters',
  abbreviation: 'L',
  createdAt: '2020-01-01T00:00:00.000Z',
  updatedAt: '2020-01-01T00:00:00.000Z',
};

const gallons: Unit = {
  id: 1,
  key: 'gallons',
  name: 'Gallons',
  abbreviation: 'gal',
  createdAt: '2020-01-01T00:00:00.000Z',
  updatedAt: '2020-01-01T00:00:00.000Z',
};

describe('formatVolumeDisplay', () => {
  it('converts back to the brewer\'s preferred unit', () => {
    // A 7 L batch is stored as 1.8492052380059227 gallons.
    expect(formatVolumeDisplay(litersToGallons(7), liters)).toBe('7.0 L');
  });

  it('rounds to one decimal rather than leaking float noise', () => {
    expect(formatVolumeDisplay(1.8492052380059227, gallons)).toBe('1.8 gal');
  });

  it('falls back to gallons when the unit is unknown', () => {
    expect(formatVolumeDisplay(5, undefined)).toBe('5.0 gal');
  });

  it('round-trips gallons and liters', () => {
    expect(gallonsToLiters(litersToGallons(19))).toBeCloseTo(19, 10);
  });
});
