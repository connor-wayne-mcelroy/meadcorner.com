import { deleteNutrientAddition } from "@/api/nutrientAdditions";
import { invalidateJournalEntryQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";

export function useDeleteNutrientAddition(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: (additionId: number) => deleteNutrientAddition(batchId, additionId),
    onSuccess: () => {
      invalidateJournalEntryQueries('nutrientAdditions', batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 