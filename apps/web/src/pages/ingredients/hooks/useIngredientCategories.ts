import { useQuery } from '@tanstack/react-query';
import { getIngredientCategories } from '../../../api/ingredientCategories';

export function useIngredientCategories() {
  return useQuery({
    queryKey: ['ingredient-categories'],
    queryFn: getIngredientCategories
  });
} 