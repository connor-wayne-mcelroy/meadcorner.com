import { useQuery } from '@tanstack/react-query';
import { getUnits } from '../../api/units';

export function useUnits() {
  return useQuery({
    queryKey: ['units'],
    queryFn: getUnits,
  });
} 