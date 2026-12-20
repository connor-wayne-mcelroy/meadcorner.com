import { useMutation } from '@tanstack/react-query';
import { queryClient } from '../../../../../api/client';
import { createReading } from '../../../../../api/readings';
import type { CreateReading } from '../../../../../schemas/readings';

interface UseCreateReadingProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useCreateReading({ batchId, onSuccess }: UseCreateReadingProps) {
  return useMutation({
    mutationFn: (data: CreateReading) => createReading(batchId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readings', batchId] });
      queryClient.invalidateQueries({ queryKey: ['fermentationStats', batchId] });
      queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      onSuccess?.();
    },
  });
}
