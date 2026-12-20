import { useQuery } from '@tanstack/react-query';
import { getTastingNotes } from '../../../../../api/tastingNotes';

interface UseTastingNotesProps {
  batchId: number;
}

export function useTastingNotes({ batchId }: UseTastingNotesProps) {
  return useQuery({
    queryKey: ['tastingNotes', batchId],
    queryFn: () => getTastingNotes(batchId),
    enabled: !!batchId,
  });
} 