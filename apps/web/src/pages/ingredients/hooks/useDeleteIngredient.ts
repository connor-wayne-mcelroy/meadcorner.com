import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteIngredient } from '../../../api/ingredients';

export function useDeleteIngredient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteIngredient,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
    }
  });
} 