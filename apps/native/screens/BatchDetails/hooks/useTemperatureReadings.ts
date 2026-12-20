import { getTemperatureReadings } from '@/api/temperatureReadings';
import { useQuery } from '@tanstack/react-query';

export function useTemperatureReadings(batchId: number) {
  return useQuery({
    queryKey: ['temperature-readings', batchId],
    queryFn: () => getTemperatureReadings(batchId),
    enabled: !!batchId,
  });
}
