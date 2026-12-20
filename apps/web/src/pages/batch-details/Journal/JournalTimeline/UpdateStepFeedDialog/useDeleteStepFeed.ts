import { useMutation } from '@tanstack/react-query';
import { deleteStepFeed } from '../../../../../api/stepFeeds';
import { queryClient } from '../../../../../api/client';

interface UseDeleteStepFeedProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useDeleteStepFeed({ batchId, onSuccess }: UseDeleteStepFeedProps) {
  return useMutation({
    mutationFn: (stepFeedId: number) => deleteStepFeed(batchId, stepFeedId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stepFeeds', batchId] });
      queryClient.invalidateQueries({ queryKey: ['fermentationStats', batchId] });
      queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      onSuccess?.();
    },
  });
}
