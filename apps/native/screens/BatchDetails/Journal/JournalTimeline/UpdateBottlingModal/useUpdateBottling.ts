import { updateBottling } from "@/api/bottlings";
import { UpdateBottling } from "@/schemas/bottlings";
import { invalidateJournalEntryQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";

export function useUpdateBottling(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: async ({ form, bottlingId }: { form: UpdateBottling; bottlingId: number }) => {
      if (!form.bottleCount || !form.bottleSize) return;

      const payload = {
        date: form.date,
        bottleCount: form.bottleCount,
        bottleSize: form.bottleSize,
        carbonationTypeId: form.carbonationTypeId,
        notes: form.notes,
        unitId: form.unitId,
      };

      return updateBottling(batchId, bottlingId, payload);
    },
    onSuccess: () => {
      invalidateJournalEntryQueries('bottlings', batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 