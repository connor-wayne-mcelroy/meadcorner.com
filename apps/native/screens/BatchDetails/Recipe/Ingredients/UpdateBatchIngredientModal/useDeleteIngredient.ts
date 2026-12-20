import { refreshRecipe } from '@/utils/insightQueries';
import { deleteBatchIngredient } from '@/api/batchIngredients';
import { queryClient } from '@/api/client';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { useMutation } from '@tanstack/react-query';

export function useDeleteIngredient(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: (ingredientId: number) => deleteBatchIngredient(batchId, ingredientId),
    onSuccess: () => {
      refreshRecipe(queryClient, batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
}
