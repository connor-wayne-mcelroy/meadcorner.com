import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateBatchIngredient } from '../../../../../api/batchIngredients';
import type { UpdateBatchIngredient } from '../../../../../schemas/batchIngredients';

interface UseUpdateBatchIngredientProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useUpdateBatchIngredient({ batchId, onSuccess }: UseUpdateBatchIngredientProps) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ batchIngredientId, data }: { batchIngredientId: number; data: UpdateBatchIngredient }) =>
      updateBatchIngredient(batchId, batchIngredientId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batchIngredients', batchId] });
      onSuccess?.();
    },
  });
} 