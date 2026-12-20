import { useErrorHandler } from '@/hooks/useErrorHandler';
import { deleteTemperatureReading } from '@/api/temperatureReadings';
import { invalidateTemperatureReadingQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';

export function useDeleteTemperatureReading(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();
  return useMutation({
    onError: handleError,
    mutationFn: (readingId: number) => deleteTemperatureReading(batchId, readingId),
    onSuccess: () => {
      invalidateTemperatureReadingQueries(batchId);
      onSuccess?.();
    },
  });
}
