import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateBatch } from '../../api/batches';
import type { UpdateMeadBatch } from '../../schemas/batch';

interface UseUpdateBatchProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useUpdateBatch({ batchId, onSuccess }: UseUpdateBatchProps) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateMeadBatch) => updateBatch(batchId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      // Fermentation status follows the batch's completed flag, and ABV its volume.
      queryClient.invalidateQueries({ queryKey: ['fermentationStats', batchId] });
      onSuccess?.();
    },
  });
} 