import { getBatch } from "@/api/batches";
import { useQuery } from "@tanstack/react-query";

export const useBatch = (id: number) => {
    return useQuery({
        queryKey: ['batches', id],
        queryFn: () => getBatch(id),
        enabled: !!id,
    });
};