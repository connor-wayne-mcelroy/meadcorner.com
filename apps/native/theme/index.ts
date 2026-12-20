import { studio } from '@meadcorner/brewing/studio';
import { createContext, useContext } from 'react';
import { lightSemanticColors, darkSemanticColors } from './semanticColors';

export const themes = {
  light: {
    mode: 'light',
    colors: {
      ...studio,
      ...lightSemanticColors,
    },
  },
  dark: {
    mode: 'dark',
    colors: {
      background: '#101316',
      surface: '#1D2228',
      text: '#F4F6F8',
      muted: '#ADB5C4',
      primary: '#B8C5FF',
      secondary: '#90B9FF',
      onPrimary: '#101316',
      divider: '#2A3036',
      subtle: '#262E36',
      faint: '#A1ADBC',
      outline: '#404951',
      success: '#83E4BD',
      warning: '#FFBD68',
      error: '#FF979B',
      ...darkSemanticColors,
    },
  },
} as const;

export const AppThemeContext = createContext<(typeof themes)[keyof typeof themes]>(themes.light);

export function useAppTheme() {
  return useContext(AppThemeContext);
}
