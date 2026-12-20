import { useErrorHandler } from '@/hooks/useErrorHandler';
import { createPhReading } from '@/api/phReadings';
import type { CreatePhReading } from '@/schemas/phReadings';
import { invalidatePhReadingQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';

interface UseCreatePhReadingOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export function useCreatePhReading(batchId: number, options: UseCreatePhReadingOptions = {}) {
  const handleError = useErrorHandler();
  return useMutation({
    mutationFn: (data: CreatePhReading) => createPhReading(batchId, data),
    onSuccess: () => {
      invalidatePhReadingQueries(batchId);
      options.onSuccess?.();
    },
    onError: options.onError ?? handleError,
  });
}
