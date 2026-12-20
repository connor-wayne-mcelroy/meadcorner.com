import { useErrorHandler } from '@/hooks/useErrorHandler';
import { refreshRecipe } from '@/utils/insightQueries';
import { updateBatchIngredient } from '@/api/batchIngredients';
import { useMutation, useQueryClient } from '@tanstack/react-query';

interface UpdateBatchIngredientPayload {
  batchIngredientId: number;
  data: {
    ingredientId: number;
    amount: number;
    unitId: number;
    notes?: string | null;
  };
}

export function useUpdateIngredient(batchId: number, onSuccess?: () => void) {
  const queryClient = useQueryClient();

  const handleError = useErrorHandler();
  return useMutation({
    onError: handleError,
    mutationFn: ({ batchIngredientId, data }: UpdateBatchIngredientPayload) =>
      updateBatchIngredient(batchId, batchIngredientId, data),
    onSuccess: () => {
      // Invalidate and refetch batch ingredients
      refreshRecipe(queryClient, batchId);
      onSuccess?.();
    },
  });
}
