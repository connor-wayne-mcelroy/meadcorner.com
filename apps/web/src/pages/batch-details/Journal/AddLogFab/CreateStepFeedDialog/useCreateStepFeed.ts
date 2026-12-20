import { useMutation } from '@tanstack/react-query';
import { queryClient } from '../../../../../api/client';
import { createStepFeed } from '../../../../../api/stepFeeds';
import type { CreateStepFeed } from '../../../../../schemas/stepFeeds';

interface UseCreateStepFeedProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useCreateStepFeed({ batchId, onSuccess }: UseCreateStepFeedProps) {
  return useMutation({
    mutationFn: (data: CreateStepFeed) => createStepFeed(batchId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stepFeeds', batchId] });
      queryClient.invalidateQueries({ queryKey: ['fermentationStats', batchId] });
      queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      onSuccess?.();
    },
  });
}
