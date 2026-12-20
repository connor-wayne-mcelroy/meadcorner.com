import { queryClient } from "@/api/client";
import { updateIngredient } from "@/api/ingredients";
import { UpdateIngredient } from "@/schemas/ingredients";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../hooks/useErrorHandler";

export function useUpdateIngredient(onSuccess?: () => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: async ({ form, ingredientId }: { form: UpdateIngredient; ingredientId: number }) => {
      return updateIngredient(ingredientId, form);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ingredients"] });
      onSuccess?.();
    },
    onError: handleError,
  });
} 