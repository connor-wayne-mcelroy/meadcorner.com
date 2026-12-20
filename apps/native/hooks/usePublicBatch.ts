import { getPublicBatch, recordPublicBatchView } from '@/api/batches';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

export function usePublicBatch(id: number) {
  const query = useQuery({
    queryKey: ['public-batch', id],
    queryFn: () => getPublicBatch(id.toString()),
    enabled: Boolean(id),
  });

  return query;
}

// Only the route owns the view event. Header, journal, recipe and like
// updates all observe the same data without recording additional visits.
export function usePublicBatchVisit(id: number) {
  const { isSuccess } = usePublicBatch(id);
  const recorded = useRef<number | null>(null);
  useEffect(() => {
    if (!id || !isSuccess || recorded.current === id) return;
    recorded.current = id;
    void recordPublicBatchView(String(id)).catch(() => {});
  }, [id, isSuccess]);
}
