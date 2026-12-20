import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateIngredient } from '../../../api/ingredients';
import type { UpdateIngredient } from '../../../schemas/ingredients';

export function useUpdateIngredient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateIngredient }) =>
      updateIngredient(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
    }
  });
} 