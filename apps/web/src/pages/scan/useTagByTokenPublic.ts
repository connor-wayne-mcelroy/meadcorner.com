import { useQuery } from '@tanstack/react-query';
import { getTagByTokenPublic } from '../../api/tagsPublic';

export function useTagByTokenPublic(token: string) {
  return useQuery({
    queryKey: ['tagByTokenPublic', token],
    queryFn: () => getTagByTokenPublic({ token }),
    enabled: !!token,
  });
} 