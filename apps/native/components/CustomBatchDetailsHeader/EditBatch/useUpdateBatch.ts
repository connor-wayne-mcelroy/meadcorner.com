import { refreshInsights } from '@/utils/insightQueries';
import { updateBatch } from '@/api/batches';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export const useUpdateBatch = () => {
  const queryClient = useQueryClient();
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Parameters<typeof updateBatch>[1] }) =>
      updateBatch(id, data),
    onSuccess: (_, { id }) => {
      void refreshInsights(queryClient);
      queryClient.invalidateQueries({ queryKey: ['batches'], exact: true });
      queryClient.invalidateQueries({ queryKey: ['public-batch', id] });
      queryClient.invalidateQueries({ queryKey: ['community-batches'] });

      queryClient.invalidateQueries({ queryKey: ['batches', id] });
      // Fermentation status follows the batch's completed flag, and ABV its volume.
      queryClient.invalidateQueries({ queryKey: ['fermentationStats', id] });
    },
    onError: handleError,
  });
};
