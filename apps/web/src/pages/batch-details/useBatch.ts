import { useQuery } from '@tanstack/react-query';
import { getBatch } from '../../api/batches';

export function useBatch(id: number) {
  return useQuery({
    queryKey: ['batch', id],
    queryFn: () => getBatch(id),
    enabled: !!id,
  });
} 