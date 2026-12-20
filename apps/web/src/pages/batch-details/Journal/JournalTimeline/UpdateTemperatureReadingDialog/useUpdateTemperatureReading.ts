import { useMutation } from '@tanstack/react-query';
import { queryClient } from '../../../../../api/client';
import { updateTemperatureReading } from '../../../../../api/temperatureReadings';
import type { UpdateTemperatureReading } from '../../../../../schemas/temperatureReadings';

interface UseUpdateTemperatureReadingProps {
  batchId: number;
  readingId: number | undefined;
  onSuccess?: () => void;
}

export function useUpdateTemperatureReading({ batchId, readingId, onSuccess }: UseUpdateTemperatureReadingProps) {
  return useMutation({
    mutationFn: (data: UpdateTemperatureReading) => {
      if (!readingId) {
        throw new Error('Reading ID is required for update');
      }
      return updateTemperatureReading(batchId, readingId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['temperature-readings', batchId] });
      onSuccess?.();
    },
  });
}
