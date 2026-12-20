import { updateStepFeed } from '@/api/stepFeeds';
import { UpdateStepFeed } from '@/schemas/stepFeeds';
import { invalidateStepFeedQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';
import { useErrorHandler } from '../../../../../hooks/useErrorHandler';

export function useUpdateStepFeed(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: ({ feedId, data }: { feedId: number; data: UpdateStepFeed }) => {
      return updateStepFeed(batchId, feedId, data);
    },
    onSuccess: () => {
      invalidateStepFeedQueries(batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
}
