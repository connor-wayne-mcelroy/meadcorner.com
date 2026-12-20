import { getTags } from '@/api/tags';
import { GetTagsQuery } from '@/schemas/tags';
import { useQuery } from '@tanstack/react-query';

export function useTags(query: GetTagsQuery) {
  return useQuery({
    queryKey: ['tags', query],
    queryFn: () => getTags(query),
  });
} 