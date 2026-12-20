import { useErrorHandler } from '@/hooks/useErrorHandler';
import { updateNote } from '@/api/notes';
import type { UpdateNote } from '@/schemas/notes';
import { invalidateJournalEntryQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';

interface UpdateNotePayload {
  noteId: number;
  data: UpdateNote;
}

export function useUpdateNote(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();
  return useMutation({
    onError: handleError,
    mutationFn: ({ noteId, data }: UpdateNotePayload) => updateNote(batchId, noteId, data),
    onSuccess: () => {
      invalidateJournalEntryQueries('notes', batchId);
      onSuccess?.();
    },
  });
}
