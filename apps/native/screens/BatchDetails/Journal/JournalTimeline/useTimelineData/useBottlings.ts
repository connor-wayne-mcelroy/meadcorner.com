import { getBottlings } from '@/api/bottlings';
import { useQuery } from '@tanstack/react-query';

export function useBottlings(batchId: number) {
  return useQuery({
    queryKey: ['bottlings', batchId],
    queryFn: () => getBottlings(batchId),
    enabled: !!batchId,
  });
} 