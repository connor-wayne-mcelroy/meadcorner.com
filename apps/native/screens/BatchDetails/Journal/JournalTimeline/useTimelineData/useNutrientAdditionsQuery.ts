import { getNutrientAdditions } from '@/api/nutrientAdditions';
import { useQuery } from '@tanstack/react-query';

export function useNutrientAdditionsQuery(batchId: number) {
  return useQuery({
    queryKey: ['nutrientAdditions', batchId],
    queryFn: () => getNutrientAdditions(batchId),
    enabled: !!batchId,
  });
} 