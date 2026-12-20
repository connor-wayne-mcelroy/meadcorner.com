import { refreshInsights } from '@/utils/insightQueries';
import { toggleBatchCommunity } from '@/api/batches';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export const useToggleBatchCommunity = () => {
  const queryClient = useQueryClient();
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: ({ id, showInCommunity }: { id: number; showInCommunity: boolean }) =>
      toggleBatchCommunity(id, { showInCommunity }),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['batches', id] });

      void refreshInsights(queryClient, 'overview');
      queryClient.invalidateQueries({ queryKey: ['batches'], exact: true });
      queryClient.invalidateQueries({ queryKey: ['public-batch', id] });
      queryClient.invalidateQueries({ queryKey: ['community-batches'] });
    },
    onError: handleError,
  });
};
