import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteNote } from '../../../../../api/notes';

interface UseDeleteNoteProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useDeleteNote({ batchId, onSuccess }: UseDeleteNoteProps) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (noteId: number) => deleteNote(batchId, noteId),
    onSuccess: () => {
      // Invalidate and refetch notes for this batch
      queryClient.invalidateQueries({ queryKey: ['notes', batchId] });
      // Also invalidate batch journal data
      queryClient.invalidateQueries({ queryKey: ['batchJournalData', batchId] });
      onSuccess?.();
    },
  });
}
