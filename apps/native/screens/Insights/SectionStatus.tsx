import { ActionButton } from '@/components/ui/Actions';
import { AppText } from '@/components/ui/Typography';
import type { UseQueryResult } from '@tanstack/react-query';
import { View } from 'react-native';

export function SectionStatus({
  query,
}: {
  query: Pick<UseQueryResult, 'isPending' | 'isError' | 'data' | 'refetch' | 'isFetching'>;
}) {
  if (query.isPending)
    return (
      <AppText variant="caption">
        {query.isFetching ? 'Loading…' : 'Waiting for a connection…'}
      </AppText>
    );
  if (!query.isError) return null;
  return (
    <View style={{ alignItems: 'flex-start' }}>
      <AppText variant="caption">
        {query.data === undefined
          ? 'Couldn’t load this section.'
          : 'Couldn’t refresh. Showing previous data.'}
      </AppText>
      <ActionButton
        compact
        title="Try again"
        variant="clear"
        loading={query.isFetching}
        onPress={() => void query.refetch()}
      />
    </View>
  );
}
