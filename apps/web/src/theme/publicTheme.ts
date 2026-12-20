import { studio } from '@meadcorner/brewing/studio';
import { meadTheme } from './meadTheme';
export const publicColors = {
  ink: studio.text,
  body: '#354353',
  muted: studio.muted,
  amber: '#A9BCF9',
  amberDeep: studio.primary,
  amberWash: '#E9EDFC',
  cream: studio.background,
  line: studio.divider,
  white: studio.surface,
} as const;
export const publicTheme = meadTheme;
