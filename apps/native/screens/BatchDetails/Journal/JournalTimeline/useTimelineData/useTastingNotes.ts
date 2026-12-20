import { getTastingNotes } from '@/api/tastingNotes';
import { useQuery } from '@tanstack/react-query';

export function useTastingNotes(batchId: number) {
  return useQuery({
    queryKey: ['tastingNotes', batchId],
    queryFn: () => getTastingNotes(batchId),
    enabled: !!batchId,
  });
} 