import { getPhotos } from '@/api/photos';
import { useQuery } from '@tanstack/react-query';

export function usePhotos(batchId: number) {
  return useQuery({
    queryKey: ['batchPhotos', batchId],
    queryFn: () => getPhotos(batchId),
    enabled: !!batchId,
  });
} 