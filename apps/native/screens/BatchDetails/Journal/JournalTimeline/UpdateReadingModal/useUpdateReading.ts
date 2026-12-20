import { updateReading } from '@/api/readings';
import { UpdateReading } from '@/schemas/readings';
import { invalidateReadingQueries } from '@/utils/queryInvalidation';
import { completeBatchAfterReadingEdit } from '@/utils/readingUtils';
import { useMutation } from '@tanstack/react-query';
import { useErrorHandler } from '../../../../../hooks/useErrorHandler';

export function useUpdateReading(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: async ({
      readingId,
      data,
      wasFinal,
    }: {
      readingId: number;
      data: UpdateReading;
      wasFinal: boolean;
    }) => {
      const reading = await updateReading(batchId, readingId, data);
      // Editing an existing final reading must not overwrite a manually
      // selected completion date. The API moves linked dates itself.
      try {
        await completeBatchAfterReadingEdit(batchId, reading, wasFinal);
      } catch {
        handleError(
          new Error('The reading was saved. Mark the batch complete in Edit batch to finish.')
        );
      }
      return reading;
    },
    onSuccess: () => {
      invalidateReadingQueries(batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
}
