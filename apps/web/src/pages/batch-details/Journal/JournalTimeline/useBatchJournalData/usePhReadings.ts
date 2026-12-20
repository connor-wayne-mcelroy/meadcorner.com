import { useQuery } from '@tanstack/react-query';
import { getPhReadings } from '../../../../../api/phReadings';

interface UsePhReadingsProps {
  batchId: number;
}

export function usePhReadings({ batchId }: UsePhReadingsProps) {
  return useQuery({
    queryKey: ['ph-readings', batchId],
    queryFn: () => getPhReadings(batchId),
    enabled: !!batchId,
  });
} 