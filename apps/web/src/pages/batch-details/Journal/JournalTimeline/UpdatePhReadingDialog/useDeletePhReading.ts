import { useMutation } from '@tanstack/react-query';
import { queryClient } from '../../../../../api/client';
import { deletePhReading } from '../../../../../api/phReadings';

interface UseDeletePhReadingProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useDeletePhReading({ batchId, onSuccess }: UseDeletePhReadingProps) {
  return useMutation({
    mutationFn: (readingId: number) => deletePhReading(batchId, readingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ph-readings', batchId] });
      onSuccess?.();
    },
  });
} 