import { useQuery } from '@tanstack/react-query';
import { getBatchIngredients } from '../../../../../api/batchIngredients';

export function useGetBatchIngredients(batchId: number) {
  return useQuery({
    queryKey: ['batchIngredients', batchId],
    queryFn: () => getBatchIngredients(batchId),
    enabled: !!batchId,
  });
} 