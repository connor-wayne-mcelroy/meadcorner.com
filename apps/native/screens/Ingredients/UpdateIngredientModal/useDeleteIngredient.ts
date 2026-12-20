import { queryClient } from "@/api/client";
import { deleteIngredient } from "@/api/ingredients";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../hooks/useErrorHandler";

export function useDeleteIngredient(onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: async (ingredientId: number) => {
      return deleteIngredient(ingredientId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ingredients"] });
      onSuccess?.();
    },
    onError: handleError,
  });
} 