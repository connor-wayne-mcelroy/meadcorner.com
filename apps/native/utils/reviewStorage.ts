import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = '@mead_corner_review_';
export const REVIEW_KEYS = {
  launchCount: `${PREFIX}launch_count`,
  meaningfulActionCount: `${PREFIX}meaningful_action_count`,
  lastPromptAt: `${PREFIX}last_prompt_at`,
} as const;

export const REVIEW_CONFIG = {
  minLaunches: 5,
  minMeaningfulActions: 1,
  cooldownDays: 120,
} as const;

export const reviewStorage = {
  async getLaunchCount(): Promise<number> {
    const raw = await AsyncStorage.getItem(REVIEW_KEYS.launchCount);
    const n = parseInt(raw ?? '0', 10);
    return Number.isNaN(n) ? 0 : n;
  },

  async setLaunchCount(value: number): Promise<void> {
    await AsyncStorage.setItem(REVIEW_KEYS.launchCount, String(value));
  },

  async getMeaningfulActionCount(): Promise<number> {
    const raw = await AsyncStorage.getItem(REVIEW_KEYS.meaningfulActionCount);
    const n = parseInt(raw ?? '0', 10);
    return Number.isNaN(n) ? 0 : n;
  },

  async setMeaningfulActionCount(value: number): Promise<void> {
    await AsyncStorage.setItem(REVIEW_KEYS.meaningfulActionCount, String(value));
  },

  async getLastPromptAt(): Promise<string | null> {
    return AsyncStorage.getItem(REVIEW_KEYS.lastPromptAt);
  },

  async setLastPromptAt(isoDate: string): Promise<void> {
    await AsyncStorage.setItem(REVIEW_KEYS.lastPromptAt, isoDate);
  },
};
