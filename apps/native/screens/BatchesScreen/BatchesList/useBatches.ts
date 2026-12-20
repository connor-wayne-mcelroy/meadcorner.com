import { getBatches } from '@/api/batches';
import { useQuery } from '@tanstack/react-query';

export const useBatches = () => {
  return useQuery({
    queryKey: ['batches'],
    queryFn: getBatches,
    // Each batch carries its fermentation status, which a reading logged on
    // another device changes. The app-wide staleTime is Infinity, so without a
    // bound of its own the list would show the status it first loaded for the
    // whole session.
    staleTime: 60_000,
    // Refreshed on screen focus: a failed refresh keeps the cached list
    // rather than raising an alert.
    meta: { silentRefreshErrors: true },
  });
};

