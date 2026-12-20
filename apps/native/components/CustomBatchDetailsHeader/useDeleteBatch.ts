import { refreshInsights } from '@/utils/insightQueries';
import { deleteBatch } from '@/api/batches';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { cancelBatchReminderNotifications } from '@/utils/reminderNotifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export const useDeleteBatch = () => {
  const queryClient = useQueryClient();
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: deleteBatch,
    onSuccess: (_, variables) => {
      void refreshInsights(queryClient);
      queryClient.invalidateQueries({ queryKey: ['batches'], exact: true });

      queryClient.removeQueries({ queryKey: ['public-batch', variables] });
      queryClient.invalidateQueries({ queryKey: ['community-batches'] });
      queryClient.removeQueries({ queryKey: ['batches', variables] });
      // The batch's reminders were deleted with it.
      void cancelBatchReminderNotifications(variables);
    },
    onError: handleError,
  });
};
