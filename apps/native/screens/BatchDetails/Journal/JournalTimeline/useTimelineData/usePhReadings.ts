import { getPhReadings } from '@/api/phReadings';
import { useQuery } from '@tanstack/react-query';

export function usePhReadings(batchId: number) {
  return useQuery({
    queryKey: ['ph-readings', batchId],
    queryFn: () => getPhReadings(batchId),
    enabled: !!batchId,
  });
} 