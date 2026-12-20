import { useQuery } from '@tanstack/react-query';
import { getReadings } from '../../../../../api/readings';

interface UseReadingsProps {
  batchId: number;
}

export function useReadings({ batchId }: UseReadingsProps) {
  return useQuery({
    queryKey: ['readings', batchId],
    queryFn: () => getReadings(batchId),
    enabled: !!batchId,
  });
} 