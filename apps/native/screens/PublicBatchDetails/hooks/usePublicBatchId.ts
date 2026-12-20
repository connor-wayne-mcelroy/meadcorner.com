import { useLocalSearchParams } from 'expo-router';

export const usePublicBatchId = (): number => {
  const params = useLocalSearchParams<{ id?: string }>();
  return parseInt(params.id ?? '0', 10);
};

