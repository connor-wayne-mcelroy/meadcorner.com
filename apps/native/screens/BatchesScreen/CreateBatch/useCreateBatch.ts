import { refreshInsights } from '@/utils/insightQueries';
import { createBatch } from '@/api/batches';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export const useCreateBatch = () => {
  const queryClient = useQueryClient();
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: createBatch,
    onSuccess: () => {
      void refreshInsights(queryClient);
      queryClient.invalidateQueries({ queryKey: ['batches'], exact: true });
    },
    onError: handleError,
  });
};
