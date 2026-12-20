import { getNotes } from '@/api/notes';
import { useQuery } from '@tanstack/react-query';

export function useNotes(batchId: number) {
  return useQuery({
    queryKey: ['notes', batchId],
    queryFn: () => getNotes(batchId),
    enabled: !!batchId,
  });
}
