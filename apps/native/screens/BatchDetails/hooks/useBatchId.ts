import { useLocalSearchParams } from 'expo-router';

export const useBatchId = (): number =>
  parseInt(useLocalSearchParams<{ id?: string }>().id ?? '0', 10);
