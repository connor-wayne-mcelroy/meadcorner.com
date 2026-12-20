import { deleteBottling } from "@/api/bottlings";
import { invalidateJournalEntryQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";

export function useDeleteBottling(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: (bottlingId: number) => deleteBottling(batchId, bottlingId),
    onSuccess: () => {
      invalidateJournalEntryQueries('bottlings', batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 