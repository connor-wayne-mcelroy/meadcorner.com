import { decimal } from './decimal';
import { gallonsToLiters, litersToGallons } from './volumeUtils';
type VolumeUnit = { id: number; key: string | null };
export interface VolumeDraft {
  text: string;
  gallons: number | undefined;
  unit?: number;
}

// Preserve unfinished decimal input. Switch units from the stored gallons,
// never from the rounded string rendered by the previous unit.
export function parseVolumeDraft(text: string, unit?: VolumeUnit): VolumeDraft | null {
  if (!/^\d*[,.]?\d*$/.test(text)) return null;
  const parsed = decimal(text);
  const gallons = Number.isFinite(parsed)
    ? unit?.key === 'liters'
      ? litersToGallons(parsed)
      : parsed
    : undefined;
  return { text, gallons, unit: unit?.id };
}
export function volumeText(gallons: number | undefined, unit?: VolumeUnit, draft?: VolumeDraft) {
  if (draft && draft.unit === unit?.id && Object.is(draft.gallons, gallons)) return draft.text;
  if (gallons == null || !Number.isFinite(gallons)) return '';
  const value = unit?.key === 'liters' ? gallonsToLiters(gallons) : gallons;
  return String(Number(value.toFixed(4)));
}
