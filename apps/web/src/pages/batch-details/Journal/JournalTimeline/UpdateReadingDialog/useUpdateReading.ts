import { completeAfterEdit } from '@meadcorner/brewing/readings';
import { useMutation } from '@tanstack/react-query';
import { updateReading } from '../../../../../api/readings';
import type { UpdateReading } from '../../../../../schemas/readings';
import { getBatch, updateBatch } from '../../../../../api/batches';
import { queryClient } from '../../../../../api/client';

interface UseUpdateReadingProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useUpdateReading({ batchId, onSuccess }: UseUpdateReadingProps) {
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

      try {
        await completeAfterEdit(batchId, reading, wasFinal, getBatch, updateBatch);
        return { completed: true };
      } catch {
        return { completed: false };
      }
    },
    onSuccess: ({ completed }) => {
      queryClient.invalidateQueries({ queryKey: ['readings', batchId] });
      queryClient.invalidateQueries({ queryKey: ['fermentationStats', batchId] });
      queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      if (completed) onSuccess?.();
    },
  });
}
