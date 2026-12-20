import { useMutation, useQueryClient } from '@tanstack/react-query';
import { addNutrientAddition } from '../../../../../api/nutrientAdditions';
import type { CreateNutrientAddition } from '../../../../../schemas/nutrientAdditions';

interface UseAddIngredientProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useAddIngredient({ batchId, onSuccess }: UseAddIngredientProps) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateNutrientAddition) => addNutrientAddition(batchId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nutrientAdditions', batchId] });
      onSuccess?.();
    },
  });
} 