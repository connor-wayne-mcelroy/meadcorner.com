import { deletePhoto } from "@/api/photos";
import { invalidateJournalEntryQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { deleteObject, ref } from "firebase/storage";
import { storage } from "../../../../../firebaseConfig";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";

export function useDeletePhoto(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: async ({ photoId, photoUrl }: { photoId: number; photoUrl: string }) => {
      // Delete from database first
      await deletePhoto(batchId, photoId);

      // If the URL is a Firebase Storage URL, delete from storage
      try {
        const storageRef = ref(storage, photoUrl);
        await deleteObject(storageRef);
      } catch (error) {
        console.warn('Failed to delete from Firebase Storage:', error);
        // Still consider it a success, since DB is clean
      }
    },
    onSuccess: () => {
      invalidateJournalEntryQueries('batchPhotos', batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 