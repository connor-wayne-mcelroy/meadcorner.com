import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createBottling } from '../../../../../api/bottlings';
import type { CreateBottling } from '../../../../../schemas/bottlings';

interface UseCreateBottlingProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useCreateBottling({ batchId, onSuccess }: UseCreateBottlingProps) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateBottling) => createBottling(batchId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bottlings', batchId] });
      onSuccess?.();
    },
  });
} 