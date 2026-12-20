import { useMutation } from '@tanstack/react-query';
import type { UpdateNutrientAddition } from '../../../../../schemas/nutrientAdditions';
import { updateNutrientAddition } from '../../../../../api/nutrientAdditions';
import { queryClient } from '../../../../../api/client';

interface UseUpdateIngredientProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useUpdateIngredient({ batchId, onSuccess }: UseUpdateIngredientProps) {
  return useMutation({
    mutationFn: ({ additionId, data }: { additionId: number; data: UpdateNutrientAddition }) =>
      updateNutrientAddition(batchId, additionId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nutrientAdditions', batchId] });
      onSuccess?.();
    },
  });
} 