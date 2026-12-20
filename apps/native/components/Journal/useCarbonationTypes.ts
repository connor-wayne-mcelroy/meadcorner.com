import { useQuery } from '@tanstack/react-query';
import { getCarbonationTypes, type CarbonationType } from '@/api/carbonationTypes';

export const useCarbonationTypes = () => {
  return useQuery<CarbonationType[]>({
    queryKey: ['carbonationTypes'],
    queryFn: getCarbonationTypes,
  });
};

