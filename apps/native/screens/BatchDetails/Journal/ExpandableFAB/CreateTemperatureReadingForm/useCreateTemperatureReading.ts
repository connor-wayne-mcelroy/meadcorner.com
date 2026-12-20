import { useErrorHandler } from '@/hooks/useErrorHandler';
import { createTemperatureReading } from '@/api/temperatureReadings';
import type { CreateTemperatureReading } from '@/schemas/temperatureReadings';
import { invalidateTemperatureReadingQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';

interface UseCreateTemperatureReadingOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export function useCreateTemperatureReading(
  batchId: number,
  options: UseCreateTemperatureReadingOptions = {}
) {
  const handleError = useErrorHandler();
  return useMutation({
    mutationFn: (data: CreateTemperatureReading) => createTemperatureReading(batchId, data),
    onSuccess: () => {
      invalidateTemperatureReadingQueries(batchId);
      options.onSuccess?.();
    },
    onError: options.onError ?? handleError,
  });
}
