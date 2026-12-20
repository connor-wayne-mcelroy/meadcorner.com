import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toggleBatchPublicity } from '../../../../api/batches';
import type { MeadBatch } from '../../../../api/batches';

export function useToggleBatchPublicity(batch: MeadBatch) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (isPublic: boolean) => toggleBatchPublicity(batch.id, { isPublic }),
    onMutate: async (isPublic) => {
      await queryClient.cancelQueries({ queryKey: ['batch', batch.id] });
      const previousBatch = queryClient.getQueryData(['batch', batch.id]);
      queryClient.setQueryData(['batch', batch.id], (old: MeadBatch) => ({
        ...old,
        isPublic,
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
    },
  });
} 