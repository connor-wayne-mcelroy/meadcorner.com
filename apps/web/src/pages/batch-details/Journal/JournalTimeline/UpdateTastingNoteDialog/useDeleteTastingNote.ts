import { useMutation } from '@tanstack/react-query';
import { queryClient } from '../../../../../api/client';
import { deleteTastingNote } from '../../../../../api/tastingNotes';

interface UseDeleteTastingNoteProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useDeleteTastingNote({ batchId, onSuccess }: UseDeleteTastingNoteProps) {
  return useMutation({
    mutationFn: (noteId: number) => deleteTastingNote(batchId, noteId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tastingNotes', batchId] });
      onSuccess?.();
    },
  });
} 