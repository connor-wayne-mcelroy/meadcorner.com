import { refreshInsights } from '@/utils/insightQueries';
import { toggleBatchPublicity } from '@/api/batches';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export const useToggleBatchPublicity = () => {
  const queryClient = useQueryClient();
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: ({ id, isPublic }: { id: number; isPublic: boolean }) =>
      toggleBatchPublicity(id, { isPublic }),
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
