import { useMutation } from '@tanstack/react-query';
import type { CreateTastingNote } from '../../../../../schemas/tastingNotes';
import { createTastingNote } from '../../../../../api/tastingNotes';
import { queryClient } from '../../../../../api/client';

interface UseCreateTastingNoteProps {
  batchId: number;
  onSuccess?: () => void;
}

export function useCreateTastingNote({ batchId, onSuccess }: UseCreateTastingNoteProps) {
  return useMutation({
    mutationFn: (data: CreateTastingNote) => createTastingNote(batchId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tastingNotes', batchId] });
      onSuccess?.();
    },
  });
} 