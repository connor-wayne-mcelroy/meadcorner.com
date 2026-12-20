import { useQuery } from '@tanstack/react-query';
import { getBottlings } from '../../../../../api/bottlings';

export function useBottlings(batchId: number) {
  return useQuery({
    queryKey: ['bottlings', batchId],
    queryFn: () => getBottlings(batchId),
    enabled: !!batchId,
  });
}
