import { refreshInsights } from '@/utils/insightQueries';
import { duplicateBatch } from '@/api/batches';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export const useDuplicateBatch = () => {
  const queryClient = useQueryClient();
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Parameters<typeof duplicateBatch>[1] }) =>
      duplicateBatch(id, data),
    onSuccess: () => {
      void refreshInsights(queryClient);
      queryClient.invalidateQueries({ queryKey: ['batches'], exact: true });
    },
    onError: handleError,
  });
};
