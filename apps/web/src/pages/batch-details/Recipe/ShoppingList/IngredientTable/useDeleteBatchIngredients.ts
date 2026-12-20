import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteBatchIngredient } from '../../../../../api/batchIngredients';

interface UseDeleteBatchIngredientsOptions {
  batchId: number;
  onSuccess?: () => void;
}

export function useDeleteBatchIngredients({ batchId, onSuccess }: UseDeleteBatchIngredientsOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (batchIngredientId: number) => deleteBatchIngredient(batchId, batchIngredientId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batchIngredients', batchId] });
      onSuccess?.();
    },
  });
} 