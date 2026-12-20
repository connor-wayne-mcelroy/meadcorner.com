import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createNote } from '../../../../../api/notes';
import type { CreateNote } from '../../../../../schemas/notes';

interface UseCreateNoteProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useCreateNote({ batchId, onSuccess }: UseCreateNoteProps) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateNote) => createNote(batchId, data),
    onSuccess: () => {
      // Invalidate and refetch notes for this batch
      queryClient.invalidateQueries({ queryKey: ['notes', batchId] });
      // Also invalidate batch journal data
      queryClient.invalidateQueries({ queryKey: ['batchJournalData', batchId] });
      onSuccess?.();
    },
  });
}
