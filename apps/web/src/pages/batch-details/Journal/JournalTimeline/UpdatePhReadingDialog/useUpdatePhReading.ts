import { useMutation } from '@tanstack/react-query';
import { queryClient } from '../../../../../api/client';
import { updatePhReading } from '../../../../../api/phReadings';
import type { UpdatePhReading } from '../../../../../schemas/phReadings';

interface UseUpdatePhReadingProps {
  batchId: number;
  readingId: number | undefined;
  onSuccess?: () => void;
}

export function useUpdatePhReading({ batchId, readingId, onSuccess }: UseUpdatePhReadingProps) {
  return useMutation({
    mutationFn: (data: UpdatePhReading) => {
      if (!readingId) {
        throw new Error('Reading ID is required for update');
      }
      return updatePhReading(batchId, readingId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ph-readings', batchId] });
      onSuccess?.();
    },
  });
} 