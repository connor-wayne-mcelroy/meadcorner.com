import { useMutation } from '@tanstack/react-query';
import { deleteNutrientAddition } from '../../../../../api/nutrientAdditions';
import { queryClient } from '../../../../../api/client';

interface UseDeleteIngredientProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useDeleteIngredient({ batchId, onSuccess }: UseDeleteIngredientProps) {
  return useMutation({
    mutationFn: (additionId: number) => deleteNutrientAddition(batchId, additionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nutrientAdditions', batchId] });
      onSuccess?.();
    },
  });
} 