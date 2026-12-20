import { useQuery } from '@tanstack/react-query';
import { getNotes } from '../../../../../api/notes';

interface UseNotesProps {
  batchId: number;
}

export function useNotes({ batchId }: UseNotesProps) {
  return useQuery({
    queryKey: ['notes', batchId],
    queryFn: () => getNotes(batchId),
    enabled: !!batchId,
  });
}
