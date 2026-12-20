import { useQuery } from '@tanstack/react-query';
import { getIngredients } from '../../../api/ingredients';

export function useIngredients() {
  const query = useQuery({
    queryKey: ['ingredients'],
    queryFn: getIngredients
  });

  // Log errors to console for debugging
  if (query.error) {
    console.error('Ingredients query error:', query.error);
  }

  return query;
} 