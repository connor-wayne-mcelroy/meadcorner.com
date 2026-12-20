import { createTastingNote } from "@/api/tastingNotes";
import { invalidateJournalEntryQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";

interface CreateTastingNoteData {
  date: string;
  rating: number;
  notes: string;
}

export function useCreateTastingNote(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: (data: CreateTastingNoteData) => {
      return createTastingNote(batchId, data);
    },
    onSuccess: () => {
      invalidateJournalEntryQueries('tastingNotes', batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 