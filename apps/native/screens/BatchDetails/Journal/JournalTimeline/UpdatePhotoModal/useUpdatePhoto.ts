import { UpdatePhoto, updatePhoto } from "@/api/photos";
import { invalidateJournalEntryQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";

export function useUpdatePhoto(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: ({ photoId, data }: { photoId: number; data: UpdatePhoto }) => {
      return updatePhoto(batchId, photoId, data);
    },
    onSuccess: () => {
      invalidateJournalEntryQueries('batchPhotos', batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 