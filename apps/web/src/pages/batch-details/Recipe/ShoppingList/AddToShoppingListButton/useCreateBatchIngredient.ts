import { useMutation, useQueryClient } from '@tanstack/react-query';
import { addBatchIngredient } from '../../../../../api/batchIngredients';
import type { CreateBatchIngredient } from '../../../../../schemas/batchIngredients';

interface UseCreateBatchIngredientProps {
  batchId: number;
}

export function useCreateBatchIngredient({ batchId }: UseCreateBatchIngredientProps) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateBatchIngredient) => addBatchIngredient(batchId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batchIngredients', batchId] });
    },
  });
} 