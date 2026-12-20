import { useMutation } from '@tanstack/react-query';
import { queryClient } from '../../../../../api/client';
import { createPhReading } from '../../../../../api/phReadings';
import type { CreatePhReading } from '../../../../../schemas/phReadings';

interface UseCreatePhReadingProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useCreatePhReading({ batchId, onSuccess }: UseCreatePhReadingProps) {
  return useMutation({
    mutationFn: (data: CreatePhReading) => createPhReading(batchId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ph-readings', batchId] });
      onSuccess?.();
    },
  });
} 