import { updateNutrientAddition } from "@/api/nutrientAdditions";
import { UpdateNutrientAddition } from "@/schemas/nutrientAdditions";
import { invalidateJournalEntryQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";

export function useUpdateNutrientAddition(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: ({ additionId, data }: { additionId: number; data: UpdateNutrientAddition }) => {
      return updateNutrientAddition(batchId, additionId, data);
    },
    onSuccess: () => {
      invalidateJournalEntryQueries('nutrientAdditions', batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 