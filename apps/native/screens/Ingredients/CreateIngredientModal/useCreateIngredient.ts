import { queryClient } from "@/api/client";
import { createIngredient, type Ingredient } from "@/api/ingredients";
import { CreateIngredient } from "@/schemas/ingredients";
import { useMutation } from "@tanstack/react-query";
import { useErrorHandler } from "../../../hooks/useErrorHandler";

export function useCreateIngredient(onSuccess?: (ingredient: Ingredient) => void) {
  const handleError = useErrorHandler();

  return useMutation({
    mutationFn: async (form: CreateIngredient) => {
      return createIngredient(form);
    },
    onSuccess: (ingredient) => {
      queryClient.invalidateQueries({ queryKey: ["ingredients"] });
      onSuccess?.(ingredient);
    },
    onError: handleError,
  });
} 