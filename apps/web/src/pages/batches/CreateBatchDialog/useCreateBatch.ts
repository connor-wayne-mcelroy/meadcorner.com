import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createBatch } from '../../../api/batches';
import type { MeadBatch } from '../../../api/batches';

interface UseCreateBatchProps {
  onSuccess?: (newBatch: MeadBatch) => void;
}

export function useCreateBatch({ onSuccess }: UseCreateBatchProps = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createBatch,
    onSuccess: (newBatch) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      onSuccess?.(newBatch);
    },
  });
} 