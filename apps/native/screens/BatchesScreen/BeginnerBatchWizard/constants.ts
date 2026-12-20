import type { BeginnerPreset, BeginnerVolumeUnit } from './types';
import { starters } from '@meadcorner/brewing/recipe';

const icons: Record<BeginnerPreset, string> = {
  traditional: 'hive',
  cyser: 'apple',
  melomel: 'local-drink',
  metheglin: 'whatshot',
};

export const PRESETS = starters.map(({ id, title, blurb }) => ({ id, title, blurb, icon: icons[id] }));

export const UNIT_SYSTEM_OPTIONS: {
  unit: BeginnerVolumeUnit;
  title: string;
  sub: string;
  icon: string;
}[] = [
  { unit: 'gallons', title: 'Gallons (US)', sub: 'Makes 1 US gallon', icon: 'straighten' },
  { unit: 'liters', title: 'Liters (Metric)', sub: 'Makes 4 liters', icon: 'science' },
];
