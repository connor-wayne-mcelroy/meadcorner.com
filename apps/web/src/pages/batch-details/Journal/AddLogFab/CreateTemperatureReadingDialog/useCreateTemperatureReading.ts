import { useMutation } from '@tanstack/react-query';
import { queryClient } from '../../../../../api/client';
import { createTemperatureReading } from '../../../../../api/temperatureReadings';
import type { CreateTemperatureReading } from '../../../../../schemas/temperatureReadings';

interface UseCreateTemperatureReadingProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useCreateTemperatureReading({ batchId, onSuccess }: UseCreateTemperatureReadingProps) {
  return useMutation({
    mutationFn: (data: CreateTemperatureReading) => createTemperatureReading(batchId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['temperature-readings', batchId] });
      onSuccess?.();
    },
  });
}
