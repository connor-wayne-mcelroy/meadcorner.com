import { useErrorHandler } from '@/hooks/useErrorHandler';
import { createNote } from '@/api/notes';
import type { CreateNote } from '@/schemas/notes';
import { invalidateJournalEntryQueries } from '@/utils/queryInvalidation';
import { useMutation } from '@tanstack/react-query';

export function useCreateNote(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();
  return useMutation({
    onError: handleError,
    mutationFn: (data: CreateNote) => createNote(batchId, data),
    onSuccess: () => {
      invalidateJournalEntryQueries('notes', batchId);
      onSuccess?.();
    },
  });
}
