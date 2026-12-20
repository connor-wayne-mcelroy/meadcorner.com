import { deleteStepFeed } from '@/api/stepFeeds';
import { invalidateStepFeedQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';
import { useErrorHandler } from '../../../../../hooks/useErrorHandler';

export function useDeleteStepFeed(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: (feedId: number) => deleteStepFeed(batchId, feedId),
    onSuccess: () => {
      invalidateStepFeedQueries(batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
}
