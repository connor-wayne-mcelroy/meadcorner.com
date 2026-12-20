import { useErrorHandler } from '@/hooks/useErrorHandler';
import { updatePhReading } from '@/api/phReadings';
import type { UpdatePhReading } from '@/schemas/phReadings';
import { invalidatePhReadingQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';

interface UpdatePhReadingParams {
  id: number;
  data: UpdatePhReading;
}

export function useUpdatePhReading(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();
  return useMutation({
    onError: handleError,
    mutationFn: ({ id, data }: UpdatePhReadingParams) => updatePhReading(batchId, id, data),
    onSuccess: () => {
      invalidatePhReadingQueries(batchId);
      onSuccess?.();
    },
  });
}
