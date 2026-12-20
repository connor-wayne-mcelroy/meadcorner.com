import { useMutation } from '@tanstack/react-query';
import { deleteReading } from '../../../../../api/readings';
import { queryClient } from '../../../../../api/client';

interface UseDeleteReadingProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useDeleteReading({ batchId, onSuccess }: UseDeleteReadingProps) {
  return useMutation({
    mutationFn: (readingId: number) => deleteReading(batchId, readingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readings', batchId] });
      queryClient.invalidateQueries({ queryKey: ['fermentationStats', batchId] });
      // Deleting the final reading can reopen the batch.
      queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
      // The batch list shows each batch's fermentation status.
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      onSuccess?.();
    },
  });
} 