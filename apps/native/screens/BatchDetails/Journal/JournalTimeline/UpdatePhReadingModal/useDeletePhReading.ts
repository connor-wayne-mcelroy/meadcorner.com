import { useErrorHandler } from '@/hooks/useErrorHandler';
import { deletePhReading } from '@/api/phReadings';
import { invalidatePhReadingQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';

export function useDeletePhReading(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();
  return useMutation({
    onError: handleError,
    mutationFn: (phReadingId: number) => deletePhReading(batchId, phReadingId),
    onSuccess: () => {
      invalidatePhReadingQueries(batchId);
      onSuccess?.();
    },
  });
}
