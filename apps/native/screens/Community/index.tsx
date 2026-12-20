import { getCommunityBatches } from '@/api/batches';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SetUpProfileBanner } from '@/components/SetUpProfileBanner';
import { CommunityBatchCard } from './CommunityBatchCard';

export function CommunityScreen() {
  const theme = useAppTheme();
  const {
    data: batches,
    isLoading,
    isRefetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['community-batches'],
    queryFn: getCommunityBatches,
  });

  if (error) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <Icon name="error-outline" type="material" size={48} color={theme.colors.error} />
        <AppText style={[styles.errorText, { color: theme.colors.error }]}>
          Failed to load community recipes
        </AppText>
        <AppText style={[styles.errorSubtext, { color: theme.colors.muted }]}>
          {error instanceof Error ? error.message : 'Unknown error'}
        </AppText>
      </View>
    );
  }

  if (isLoading && !batches) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <FlatList
        data={batches ?? []}
        renderItem={({ item }) => <CommunityBatchCard batch={item} />}
        keyExtractor={(item) => `community-batch-${item.id}`}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<SetUpProfileBanner />}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => refetch()}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={[styles.centerContent, { padding: 20 }]}>
            <Icon name="image" type="material" size={48} color={theme.colors.muted} />
            <AppText style={[styles.emptyText, { color: theme.colors.muted }]}>
              No community recipes yet
            </AppText>
            <AppText style={[styles.emptySubtext, { color: theme.colors.muted }]}>
              Check back soon for shared batches!
            </AppText>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  contentContainer: {
    padding: 0,
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    textAlign: 'center',
  },
  emptyText: {
    marginTop: 12,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptySubtext: {
    marginTop: 8,
    fontSize: 14,
    textAlign: 'center',
  },
  errorSubtext: {
    marginTop: 8,
    fontSize: 12,
    textAlign: 'center',
  },
});
