import { createBottling } from "@/api/bottlings";
import { CreateBottling } from "@/schemas/bottlings";
import { invalidateJournalEntryQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";

export function useCreateBottling(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: async (form: CreateBottling) => {
      if (!form.bottleCount || !form.bottleSize) return;
      
      const payload = {
        date: form.date,
        bottleCount: form.bottleCount,
        bottleSize: form.bottleSize,
        carbonationTypeId: form.carbonationTypeId,
        notes: form.notes,
        unitId: form.unitId,
      };
      
      return createBottling(batchId, payload);
    },
    onSuccess: () => {
      invalidateJournalEntryQueries('bottlings', batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 