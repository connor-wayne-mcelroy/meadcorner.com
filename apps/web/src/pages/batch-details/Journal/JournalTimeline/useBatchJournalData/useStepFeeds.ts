import { useQuery } from '@tanstack/react-query';
import { getStepFeeds } from '../../../../../api/stepFeeds';

interface UseStepFeedsProps {
  batchId: number;
}

export function useStepFeeds({ batchId }: UseStepFeedsProps) {
  return useQuery({
    queryKey: ['stepFeeds', batchId],
    queryFn: () => getStepFeeds(batchId),
    enabled: !!batchId,
  });
}
