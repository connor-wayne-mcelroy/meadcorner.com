import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { getPublicBatch, recordPublicBatchView } from '../api/batches';

// Both the public share route and the signed-in community route record a
// visit once, even when a like or background refresh replaces cached data.
export function usePublicBatch(id: string | number | undefined) {
  const recorded = useRef<string | undefined>(undefined);
  const query = useQuery({
    queryKey: ['public-batch', String(id)],
    queryFn: () => getPublicBatch(String(id)),
    enabled: Boolean(id),
  });
  useEffect(() => {
    if (!id || !query.isSuccess || recorded.current === String(id)) return;
    recorded.current = String(id);
    void recordPublicBatchView(String(id)).catch(() => {});
  }, [id, query.isSuccess]);
  return query;
}
