import { AppText } from '@/components/ui/Typography';
import { compareDesc } from '@/utils/date';
import { useAppTheme } from '@/theme';
import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { BatchItem } from './BatchItem';
import { BatchesToolbar, type SortOption } from './BatchesToolbar';
import { NoBatchesYet } from './NoBatchesYet';
import { useBatches } from './useBatches';

export function BatchesList() {
  const theme = useAppTheme();
  const { data: batches, isLoading, refetch } = useBatches();
  // Coming back from a batch leaves this list mounted, and React Query's
  // refetch-on-focus isn't wired to screen focus on native: refetch a stale
  // list, whose fermentation statuses a reading logged elsewhere may change.
  const queryClient = useQueryClient();
  useFocusEffect(
    useCallback(() => {
      queryClient.refetchQueries(
        { queryKey: ['batches'], stale: true, type: 'active' },
        { cancelRefetch: false },
      );
    }, [queryClient]),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('date');

  const filteredAndSortedBatches = useMemo(() => {
    if (!batches) return [];

    let filtered = [...batches];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (batch) =>
          batch.name.toLowerCase().includes(query) ||
          batch.description?.toLowerCase().includes(query),
      );
    }

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'date':
          return compareDesc(a.startDate, b.startDate);
        case 'volume':
          return b.gallons - a.gallons;
        default:
          return 0;
      }
    });
  }, [batches, searchQuery, sortBy]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <BatchesToolbar
        query={searchQuery}
        sort={sortBy}
        onSearchChange={setSearchQuery}
        onSortChange={setSortBy}
      />
      <FlatList
        style={styles.flatList}
        contentContainerStyle={{ paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        data={filteredAndSortedBatches}
        renderItem={({ item, index }) => (
          <BatchItem batch={item} isLast={index === filteredAndSortedBatches.length - 1} />
        )}
        keyExtractor={(item) => item.id.toString()}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetch}
            colors={[theme.colors.primary]}
          />
        }
        ListEmptyComponent={
          !isLoading && batches && batches.length === 0 ? (
            <NoBatchesYet />
          ) : !isLoading && batches && searchQuery ? (
            <AppText style={{ padding: 24, textAlign: 'center', color: theme.colors.muted }}>
              No batches match your search.
            </AppText>
          ) : null
        }
      />
    </View>
  );
}

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flatList: {
    flex: 1,
  },
});
