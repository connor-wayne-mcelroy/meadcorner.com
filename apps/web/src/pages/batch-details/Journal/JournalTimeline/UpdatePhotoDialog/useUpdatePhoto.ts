import { useMutation } from '@tanstack/react-query';
import { updatePhoto } from '../../../../../api/photos';
import type { UpdatePhoto } from '../../../../../schemas/photos';
import { queryClient } from '../../../../../api/client';

interface UseUpdatePhotoProps {
  batchId: number;
  onSuccess?: () => void;
  onError?: () => void;
}

export function useUpdatePhoto({ batchId, onSuccess, onError }: UseUpdatePhotoProps) {
  return useMutation({
    mutationFn: ({ photoId, data }: { photoId: number; data: UpdatePhoto }) =>
      updatePhoto(batchId, photoId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batchPhotos', batchId] });
      onSuccess?.();
    },
    onError: () => {
      onError?.();
    },
  });
} 