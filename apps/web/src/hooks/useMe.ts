import { useQuery } from '@tanstack/react-query';
import { getMe } from '../api/users';
import { useAccountReady } from './useAccountReady';

export function useMe() {
  const accountReady = useAccountReady();
  return useQuery({
    queryKey: ['me'],
    queryFn: getMe,
    enabled: accountReady,
  });
}
