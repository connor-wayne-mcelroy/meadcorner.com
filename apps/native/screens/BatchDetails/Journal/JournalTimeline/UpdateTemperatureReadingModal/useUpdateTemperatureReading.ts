import { useErrorHandler } from '@/hooks/useErrorHandler';
import { updateTemperatureReading } from '@/api/temperatureReadings';
import type { UpdateTemperatureReading } from '@/schemas/temperatureReadings';
import { invalidateTemperatureReadingQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';

interface UpdateTemperatureReadingParams {
  id: number;
  data: UpdateTemperatureReading;
}

export function useUpdateTemperatureReading(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();
  return useMutation({
    onError: handleError,
    mutationFn: ({ id, data }: UpdateTemperatureReadingParams) =>
      updateTemperatureReading(batchId, id, data),
    onSuccess: () => {
      invalidateTemperatureReadingQueries(batchId);
      onSuccess?.();
    },
  });
}
