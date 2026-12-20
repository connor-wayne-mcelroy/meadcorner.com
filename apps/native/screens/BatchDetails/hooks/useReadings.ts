import { getReadings } from '@/api/readings';
import { useQuery } from '@tanstack/react-query';

export function useReadings(batchId: number) {
  return useQuery({
    queryKey: ['readings', batchId],
    queryFn: () => getReadings(batchId),
    enabled: !!batchId,
  });
}
