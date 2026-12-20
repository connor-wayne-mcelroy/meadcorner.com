import { useMutation, useQueryClient } from '@tanstack/react-query';
import { likeBatch, unlikeBatch } from '@/api/likes';
import type { PublicBatch } from '@/api/batches';
import { useErrorHandler } from './useErrorHandler';

type PublicBatchWithLike = PublicBatch & { viewerHasLiked?: boolean };

export function useToggleBatchLike(batchId: number) {
  const queryClient = useQueryClient();
  const handleError = useErrorHandler();

  const mutation = useMutation({
    mutationFn: (next: boolean) => (next ? likeBatch(batchId) : unlikeBatch(batchId)),
    onMutate: async (next: boolean) => {
      await queryClient.cancelQueries({ queryKey: ['public-batch', batchId] });
      const previous = queryClient.getQueryData<PublicBatchWithLike>(['public-batch', batchId]);
      if (previous) {
        const prevLiked = previous.viewerHasLiked ?? false;
        const delta = next === prevLiked ? 0 : (next ? 1 : -1);
        queryClient.setQueryData<PublicBatchWithLike>(['public-batch', batchId], {
          ...previous,
          viewerHasLiked: next,
          batch: {
            ...previous.batch,
            likeCount: Math.max(0, (previous.batch.likeCount ?? 0) + delta),
          },
        });
      }
      return { previous };
    },
    onError: (err, _next, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['public-batch', batchId], context.previous);
      }
      handleError(err);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['public-batch', batchId] });
      queryClient.invalidateQueries({ queryKey: ['community-batches'] });
    },
  });

  return {
    toggleLike: mutation.mutate,
    isPending: mutation.isPending,
  };
}
