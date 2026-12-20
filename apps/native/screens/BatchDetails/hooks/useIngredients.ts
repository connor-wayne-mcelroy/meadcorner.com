import { getIngredients } from "@/api/ingredients";
import { useQuery } from "@tanstack/react-query";

export function useIngredients() {
  return useQuery({
    queryKey: ["ingredients"],
    queryFn: getIngredients,
  });
} 