import { useAuth } from '../../../../../hooks/useAuth';
import { removeJournalFiles } from '../../../../../utils/privateUploads';
import { useMutation } from '@tanstack/react-query';
import { queryClient } from '../../../../../api/client';
import { deletePhoto } from '../../../../../api/photos';

interface UseDeletePhotoProps {
  batchId: number;
  onSuccess?: (cleanupConfirmed: boolean) => void;
}

export function useDeletePhoto({ batchId, onSuccess }: UseDeletePhotoProps) {
  const { currentUser } = useAuth();
  return useMutation({
    mutationFn: async ({ photoId, photoUrl }: { photoId: number; photoUrl: string }) => {
      if (!currentUser) throw new Error('Please sign in again.');
      await deletePhoto(batchId, photoId);
      try {
        const { getStorage, ref, deleteObject, getMetadata } = await import('firebase/storage');
        const storage = getStorage();
        return await removeJournalFiles(photoUrl, currentUser.uid, {
          bucket: ref(storage).bucket,
          metadata: async path => (await getMetadata(ref(storage, path))).customMetadata,
          remove: path => deleteObject(ref(storage, path)),
        });
      } catch {
        return false;
      }
    },
    onSuccess: (cleanupConfirmed) => {
      queryClient.invalidateQueries({ queryKey: ['batchPhotos', batchId] });
      onSuccess?.(cleanupConfirmed);
    },
  });
}
