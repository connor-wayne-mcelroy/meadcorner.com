import { getIngredientCategories } from '@/api/ingredientCategories';
import { useQuery } from '@tanstack/react-query';

export function useIngredientCategories() {
  return useQuery({
    queryKey: ['ingredientCategories'],
    queryFn: getIngredientCategories,
  });
} 
