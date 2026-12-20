import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UpdateBottling } from '../../../../../schemas/bottlings';
import { updateBottling } from '../../../../../api/bottlings';

interface UseUpdateBottlingProps {
  batchId: number;
  bottlingId: number;
  onSuccess?: () => void;
}

export function useUpdateBottling({ batchId, bottlingId, onSuccess }: UseUpdateBottlingProps) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateBottling) => updateBottling(batchId, bottlingId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bottlings', batchId] });
      onSuccess?.();
    },
  });
}
