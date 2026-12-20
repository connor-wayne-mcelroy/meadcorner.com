import { gallonsToLiters } from './measurements';
export { gallonsToLiters, litersToGallons } from './measurements';

type Unit = { key: string | null; abbreviation: string; name: string };

/**
 * Formats volume display based on batch unit preferences
 */
export function formatVolume(
  gallons: number,
  unit?: Unit
): { value: number; abbreviation: string; unit: string } {
  // If no unit info, default to gallons
  if (!unit) {
    return {
      value: gallons,
      abbreviation: 'gal',
      unit: 'Gallons',
    };
  }

  // If unit is liters, convert
  if (unit.key === 'liters') {
    return {
      value: gallonsToLiters(gallons),
      abbreviation: unit.abbreviation,
      unit: unit.name,
    };
  }

  // Otherwise, use gallons with the provided unit info
  return {
    value: gallons,
    abbreviation: unit.abbreviation,
    unit: unit.name,
  };
}

/**
 * Formats volume for display with value and unit abbreviation
 */
export function formatVolumeDisplay(gallons: number, unit?: Unit): string {
  const formatted = formatVolume(gallons, unit);
  return `${formatted.value.toFixed(1)} ${formatted.abbreviation}`;
}
