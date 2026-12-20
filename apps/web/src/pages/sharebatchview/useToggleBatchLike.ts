import { useMutation, useQueryClient } from '@tanstack/react-query';
import { likeBatch, unlikeBatch } from '../../api/likes';
import type { PublicBatch } from '../../api/batches';

type PublicBatchWithLike = PublicBatch & { viewerHasLiked?: boolean };

export function useToggleBatchLike(publicBatchId: string | undefined, internalBatchId: number | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (next: boolean) => {
      if (internalBatchId === undefined) throw new Error('Missing batch id');
      return next ? likeBatch(internalBatchId) : unlikeBatch(internalBatchId);
    },
    onMutate: async (next: boolean) => {
      if (publicBatchId === undefined) return;
      await queryClient.cancelQueries({ queryKey: ['public-batch', publicBatchId] });
      const previous = queryClient.getQueryData<PublicBatchWithLike>(['public-batch', publicBatchId]);
      if (previous) {
        const prevLiked = previous.viewerHasLiked ?? false;
        const delta = next === prevLiked ? 0 : (next ? 1 : -1);
        queryClient.setQueryData<PublicBatchWithLike>(['public-batch', publicBatchId], {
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
    onError: (_err, _next, context) => {
      if (publicBatchId !== undefined && context?.previous) {
        queryClient.setQueryData(['public-batch', publicBatchId], context.previous);
      }
    },
    onSettled: () => {
      if (publicBatchId !== undefined) {
        queryClient.invalidateQueries({ queryKey: ['public-batch', publicBatchId] });
      }
      queryClient.invalidateQueries({ queryKey: ['community-batches'] });
    },
  });
}
