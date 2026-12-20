import { applyLike, restoreLike } from '@meadcorner/brewing/community';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { likeBatch, unlikeBatch } from '@/api/likes';
import type { CommunityBatchList } from '@/api/batches';
import { useErrorHandler } from './useErrorHandler';

export function useToggleCommunityLike(batchId: number) {
  const queryClient = useQueryClient();
  const handleError = useErrorHandler();

  const mutation = useMutation({
    mutationKey: ['community-like'],
    mutationFn: (next: boolean) => (next ? likeBatch(batchId) : unlikeBatch(batchId)),
    onMutate: async (next: boolean) => {
      await queryClient.cancelQueries({ queryKey: ['community-batches'] });
      const previous = queryClient.getQueryData<CommunityBatchList>(['community-batches']);
      if (previous)
        queryClient.setQueryData(['community-batches'], applyLike(previous, batchId, next));
      return { previous: previous?.find((row) => row.id === batchId) };
    },
    onError: (err, _next, context) => {
      const previous = context?.previous;
      if (previous)
        queryClient.setQueryData<CommunityBatchList>(
          ['community-batches'],
          (current) => current && restoreLike(current, previous)
        );
      handleError(err);
    },
    onSettled: () => {
      // Only the last outstanding like should refetch the shared list.
      if (queryClient.isMutating({ mutationKey: ['community-like'] }) === 1)
        void queryClient.invalidateQueries({ queryKey: ['community-batches'] });
      queryClient.invalidateQueries({ queryKey: ['public-batch', batchId] });
    },
  });

  return {
    toggleLike: mutation.mutate,
    isPending: mutation.isPending,
  };
}
