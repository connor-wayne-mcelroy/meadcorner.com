import { CreatePhoto, createPhoto } from "@/api/photos";
import { invalidateJournalEntryQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";
import { waitForCompressedImages } from "../../../../../utils/imageUtils";
import { uploadImageToFirebase } from "../../../../../utils/uploadImage";

export function useCreatePhoto(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: async (data: CreatePhoto) => {
      if (!data.url) return;
      
      // Check if the URL is a local file path (starts with file://)
      if (data.url.startsWith('file://')) {
        // Upload to Firebase Storage first
        const firebaseUrl = await uploadImageToFirebase(data.url);
        
        // Wait for compressed images to be available
        await waitForCompressedImages(firebaseUrl);
        
        // Create photo with Firebase Storage URL
        return createPhoto(batchId, {
          ...data,
          url: firebaseUrl,
        });
      } else {
        // URL is already a Firebase Storage URL, wait for compressed images
        await waitForCompressedImages(data.url);
        
        // Create photo directly
        return createPhoto(batchId, data);
      }
    },
    onSuccess: () => {
      invalidateJournalEntryQueries('batchPhotos', batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 