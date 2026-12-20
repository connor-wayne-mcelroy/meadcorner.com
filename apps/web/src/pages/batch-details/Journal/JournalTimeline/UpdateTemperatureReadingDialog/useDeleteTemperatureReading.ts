import { useMutation } from '@tanstack/react-query';
import { queryClient } from '../../../../../api/client';
import { deleteTemperatureReading } from '../../../../../api/temperatureReadings';

interface UseDeleteTemperatureReadingProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useDeleteTemperatureReading({ batchId, onSuccess }: UseDeleteTemperatureReadingProps) {
  return useMutation({
    mutationFn: (readingId: number) => deleteTemperatureReading(batchId, readingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['temperature-readings', batchId] });
      onSuccess?.();
    },
  });
}
