import { uploadName } from '../../../../../utils/privateUploads';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '../../../../../hooks/useAuth';
import { queryClient } from '../../../../../api/client';
import { createPhoto } from '../../../../../api/photos';
import { waitForCompressedImages } from '../../../../../utils/imageUtils';
import { prepareImageUpload } from '../../../../../utils/prepareUpload';

interface UploadPhotoInput {
  file: File;
  caption?: string;
  date: string;
}

interface UseUploadPhotoProps {
  batchId: number;
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

export function useUploadPhoto({ batchId, onSuccess, onError }: UseUploadPhotoProps) {
  const { currentUser } = useAuth();

  return useMutation({
    mutationFn: async ({ file, caption, date }: UploadPhotoInput) => {
      if (!currentUser) throw new Error('User not authenticated');
      const upload = await prepareImageUpload(file);
      const { id, name } = uploadName(upload.type);
      const { getStorage, ref, uploadBytes, getDownloadURL } = await import('firebase/storage');
      const storageRef = ref(getStorage(), `user_uploads/${currentUser.uid}/${name}`);
      const snapshot = await uploadBytes(storageRef, upload, { customMetadata: { mcPhotoId: id } });
      const downloadURL = await getDownloadURL(snapshot.ref);
      // Best-effort wait for resized variants (256 and 1080)
      try {
        await waitForCompressedImages(downloadURL, 3, 3000);
      } catch {
        // Proceed regardless
      }
      return createPhoto(batchId, { url: downloadURL, caption, date });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batchPhotos', batchId] });
      onSuccess?.();
    },
    onError: (error) => {
      onError?.(error);
    },
  });
}
