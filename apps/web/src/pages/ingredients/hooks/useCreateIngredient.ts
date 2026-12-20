import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createIngredient } from '../../../api/ingredients';

export function useCreateIngredient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createIngredient,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
    }
  });
} 