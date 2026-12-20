import { getUnits } from "@/api/units";
import { useQuery } from "@tanstack/react-query";

export function useUnits() {
  return useQuery({
    queryKey: ["units"],
    queryFn: getUnits,
  });
} 