import { deleteTastingNote } from "@/api/tastingNotes";
import { invalidateJournalEntryQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";

export function useDeleteTastingNote(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: (noteId: number) => deleteTastingNote(batchId, noteId),
    onSuccess: () => {
      invalidateJournalEntryQueries('tastingNotes', batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 