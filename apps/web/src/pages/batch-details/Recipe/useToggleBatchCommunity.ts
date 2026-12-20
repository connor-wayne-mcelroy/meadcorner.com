import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toggleBatchCommunity } from '../../../api/batches';
import type { MeadBatch } from '../../../api/batches';

export function useToggleBatchCommunity(batch: MeadBatch) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (showInCommunity: boolean) => toggleBatchCommunity(batch.id, { showInCommunity }),
    onMutate: async (showInCommunity) => {
      await queryClient.cancelQueries({ queryKey: ['batch', batch.id] });
      const previousBatch = queryClient.getQueryData(['batch', batch.id]);
      queryClient.setQueryData(['batch', batch.id], (old: MeadBatch) => ({
        ...old,
        showInCommunity,
      }));
      return { previousBatch };
    },
    onError: (_1, _2, context) => {
      if (context?.previousBatch) {
        queryClient.setQueryData(['batch', batch.id], context.previousBatch);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['batch', batch.id] });
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['community-batches'] });
    },
  });
}

