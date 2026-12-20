import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateNote } from '../../../../../api/notes';
import type { UpdateNote } from '../../../../../schemas/notes';

interface UseUpdateNoteProps {
  batchId: number;
  onSuccess?: () => void;
}

interface UpdateNoteParams {
  noteId: number;
  data: UpdateNote;
}

export function useUpdateNote({ batchId, onSuccess }: UseUpdateNoteProps) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ noteId, data }: UpdateNoteParams) => updateNote(batchId, noteId, data),
    onSuccess: () => {
      // Invalidate and refetch notes for this batch
      queryClient.invalidateQueries({ queryKey: ['notes', batchId] });
      // Also invalidate batch journal data
      queryClient.invalidateQueries({ queryKey: ['batchJournalData', batchId] });
      onSuccess?.();
    },
  });
}
