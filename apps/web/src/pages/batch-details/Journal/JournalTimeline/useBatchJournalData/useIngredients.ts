import { useQuery } from '@tanstack/react-query';
import { getNutrientAdditions } from '../../../../../api/nutrientAdditions';

interface UseIngredientsProps {
  batchId: number;
}

export function useIngredients({ batchId }: UseIngredientsProps) {
  return useQuery({
    queryKey: ['nutrientAdditions', batchId],
    queryFn: () => getNutrientAdditions(batchId),
    enabled: !!batchId,
  });
} 