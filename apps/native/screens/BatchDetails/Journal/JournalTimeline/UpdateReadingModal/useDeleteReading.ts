import { deleteReading } from "@/api/readings";
import { invalidateReadingQueries } from "@/utils/queryInvalidation";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../../../hooks/useErrorHandler";

export function useDeleteReading(batchId: number, onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: (readingId: number) => deleteReading(batchId, readingId),
    onSuccess: () => {
      invalidateReadingQueries(batchId);
      onSuccess?.();
    },
    onError: handleError,
  });
} 