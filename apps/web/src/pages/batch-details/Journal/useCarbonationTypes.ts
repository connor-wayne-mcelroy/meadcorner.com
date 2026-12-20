import { useQuery } from '@tanstack/react-query';
import { getCarbonationTypes } from '../../../api/carbonationTypes';

export function useCarbonationTypes() {
  return useQuery({
    queryKey: ['carbonation-types'],
    queryFn: getCarbonationTypes
  });
} 