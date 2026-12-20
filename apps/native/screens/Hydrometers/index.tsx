import { hydrometerSetupKey, hydrometersKey, useUid } from '@/hooks/hydrometers/useHydrometers';
import { useQueryClient } from '@tanstack/react-query';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { HydrometerList } from './HydrometerList';
import { SetupCard } from './SetupCard';

export function HydrometersScreen() {
  const theme = useAppTheme();
  const queryClient = useQueryClient();
  const uid = useUid();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: hydrometersKey(uid) }),
      queryClient.invalidateQueries({ queryKey: hydrometerSetupKey(uid) }),
    ]);
  }, [queryClient, uid]);

  // React Query's refetch-on-focus isn't wired to app/screen focus on native.
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const onPullToRefresh = async () => {
    setRefreshing(true);
    try { await refresh(); } finally { setRefreshing(false); }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onPullToRefresh} />}
      >
        <AppText style={[styles.intro, { color: theme.colors.muted }]}>
          Connect a digital hydrometer and Batch Journal records its gravity and temperature for you.
        </AppText>
        <View style={styles.section}><SetupCard /></View>
        <View style={styles.section}><HydrometerList /></View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal:20,paddingBottom:36 },
  intro: { fontSize: 15, lineHeight: 22, marginBottom: 16 },
  section: { marginBottom: 0 },
});
