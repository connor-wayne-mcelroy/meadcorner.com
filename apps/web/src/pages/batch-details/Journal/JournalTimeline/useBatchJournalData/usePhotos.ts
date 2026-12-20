import { useQuery } from '@tanstack/react-query';
import { getPhotos } from '../../../../../api/photos';

interface UsePhotosProps {
  batchId: number;
}

export function usePhotos({ batchId }: UsePhotosProps) {
  return useQuery({
    queryKey: ['batchPhotos', batchId],
    queryFn: () => getPhotos(batchId),
    enabled: !!batchId,
  });
} 