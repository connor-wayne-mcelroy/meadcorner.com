import { createReading } from '@/api/readings';
import { CreateReading } from '@/schemas/readings';
import { invalidateReadingQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';
import { useErrorHandler } from '../../../../../hooks/useErrorHandler';

export function useCreateReading(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: (data: CreateReading) => createReading(batchId, data),
    onSuccess: () => {
      invalidateReadingQueries(batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
}
