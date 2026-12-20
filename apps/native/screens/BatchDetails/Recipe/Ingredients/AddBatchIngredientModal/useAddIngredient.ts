import { refreshRecipe } from '@/utils/insightQueries';
import { addBatchIngredient } from '@/api/batchIngredients';
import { queryClient } from '@/api/client';
import { CreateBatchIngredient } from '@/schemas/batchIngredients';
import { useMutation } from '@tanstack/react-query';
import { useErrorHandler } from '../../../../../hooks/useErrorHandler';

export function useAddIngredient(batchId: number) {
  const handleError = useErrorHandler();

  const addIngredient = useMutation({
    mutationFn: (data: CreateBatchIngredient) => addBatchIngredient(batchId, data),
    onSuccess: () => {
      refreshRecipe(queryClient, batchId);
    },
    onError: handleError,
  });

  return {
    addIngredient,
  } as const;
}
