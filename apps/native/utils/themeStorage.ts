import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_STORAGE_KEY = '@mead_corner_theme_mode';

export const themeStorage = {
  async getThemeMode(): Promise<'light' | 'dark' | null> {
    try {
      const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      return stored === 'light' || stored === 'dark' ? stored : null;
    } catch (error) {
      console.warn('Failed to load theme mode:', error);
      return null;
    }
  },

  async setThemeMode(mode: 'light' | 'dark'): Promise<void> {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch (error) {
      console.warn('Failed to save theme mode:', error);
    }
  }
};
