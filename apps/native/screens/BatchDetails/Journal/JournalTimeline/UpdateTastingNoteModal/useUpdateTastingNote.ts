import { updateTastingNote } from "@/api/tastingNotes";
import { UpdateTastingNote } from "@/schemas/tastingNotes";
import { invalidateJournalEntryQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";

export function useUpdateTastingNote(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: ({ noteId, data }: { noteId: number; data: UpdateTastingNote }) => {
      return updateTastingNote(batchId, noteId, data);
    },
    onSuccess: () => {
      invalidateJournalEntryQueries('tastingNotes', batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 