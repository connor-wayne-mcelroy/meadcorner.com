import { getStepFeeds } from '@/api/stepFeeds';
import { useQuery } from '@tanstack/react-query';

export function useStepFeedsQuery(batchId: number) {
  return useQuery({
    queryKey: ['stepFeeds', batchId],
    queryFn: () => getStepFeeds(batchId),
    enabled: !!batchId,
  });
}
