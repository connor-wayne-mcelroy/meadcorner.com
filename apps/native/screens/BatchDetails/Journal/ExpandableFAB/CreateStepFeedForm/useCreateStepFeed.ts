import { createStepFeed } from '@/api/stepFeeds';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { CreateStepFeed } from '@/schemas/stepFeeds';
import { invalidateStepFeedQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';

export function useCreateStepFeed(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: (data: CreateStepFeed) => createStepFeed(batchId, data),
    onSuccess: () => {
      invalidateStepFeedQueries(batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
}
