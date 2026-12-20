import { useErrorHandler } from '@/hooks/useErrorHandler';
import { deleteNote } from '@/api/notes';
import { invalidateJournalEntryQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';

export function useDeleteNote(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();
  return useMutation({
    onError: handleError,
    mutationFn: (noteId: number) => deleteNote(batchId, noteId),
    onSuccess: () => {
      invalidateJournalEntryQueries('notes', batchId);
      onSuccess?.();
    },
  });
}
