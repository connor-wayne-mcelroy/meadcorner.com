import { useMutation } from '@tanstack/react-query';
import type { UpdateTastingNote } from '../../../../../schemas/tastingNotes';
import { updateTastingNote } from '../../../../../api/tastingNotes';
import { queryClient } from '../../../../../api/client';

interface UseUpdateTastingNoteProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useUpdateTastingNote({ batchId, onSuccess }: UseUpdateTastingNoteProps) {
  return useMutation({
    mutationFn: ({ noteId, data }: { noteId: number; data: UpdateTastingNote }) =>
      updateTastingNote(batchId, noteId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tastingNotes', batchId] });
      onSuccess?.();
    },
  });
} 