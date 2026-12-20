import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteBottling } from '../../../../../api/bottlings';

interface UseDeleteBottlingProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useDeleteBottling({ batchId, onSuccess }: UseDeleteBottlingProps) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bottlingId: number) => deleteBottling(batchId, bottlingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bottlings', batchId] });
      onSuccess?.();
    },
  });
} 