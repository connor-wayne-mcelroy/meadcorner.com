import { useQuery } from '@tanstack/react-query';
import { getTemperatureReadings } from '../../../../../api/temperatureReadings';

interface UseTemperatureReadingsProps {
  batchId: number;
}

export function useTemperatureReadings({ batchId }: UseTemperatureReadingsProps) {
  return useQuery({
    queryKey: ['temperature-readings', batchId],
    queryFn: () => getTemperatureReadings(batchId),
    enabled: !!batchId,
  });
}
