import { queryClient } from '@/api/client';
import { createTag } from '@/api/tags';
import { Tag } from '@/schemas/tags';
import { useMutation } from '@tanstack/react-query';
import { useErrorHandler } from '../../hooks/useErrorHandler';

export function useCreateTag(onSuccess?: (tag: Tag) => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: async () => {
      return createTag();
    },
    onSuccess: (tag) => {
      queryClient.invalidateQueries({ queryKey: ['tags'] });
      onSuccess?.(tag);
    },
    onError: (error) => {
      handleError(error);
    },
  });
}
