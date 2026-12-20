import { addNutrientAddition } from "@/api/nutrientAdditions";
import { CreateNutrientAddition } from "@/schemas/nutrientAdditions";
import { invalidateJournalEntryQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";

export function useCreateNutrientAddition(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: (data: CreateNutrientAddition) => {
      return addNutrientAddition(batchId, data);
    },
    onSuccess: () => {
      invalidateJournalEntryQueries('nutrientAdditions', batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 