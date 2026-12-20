import { useQuery } from '@tanstack/react-query';
import { getTags } from '../../api/tags';
import type { GetTagsQuery } from '../../schemas/tags';

export function useTags(query: GetTagsQuery) {
  return useQuery({
    queryKey: ['tags', query],
    queryFn: () => getTags(query),
  });
} 