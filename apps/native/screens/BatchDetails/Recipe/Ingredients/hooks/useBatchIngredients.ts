import { getBatchIngredients } from '@/api/batchIngredients';
import { useQuery } from '@tanstack/react-query';

export function useBatchIngredients(batchId: number) {
  return useQuery({
    queryKey: ['batchIngredients', batchId],
    queryFn: () => getBatchIngredients(batchId),
    enabled: !!batchId,
  });
}
