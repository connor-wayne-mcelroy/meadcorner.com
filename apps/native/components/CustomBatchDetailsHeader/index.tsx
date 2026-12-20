import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBatch } from '@/hooks/useBatch';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { router } from 'expo-router';
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { MenuButton } from './MenuButton';

export function CustomBatchDetailsHeader({ batchId }: { batchId: number }) {
  const theme = useAppTheme();
  const insets=useSafeAreaInsets();
  const { data: batch, isPending, isError } = useBatch(batchId);

  return (
    <View style={[
      styles.header,
      { paddingTop:insets.top+8, backgroundColor: theme.colors.background, borderBottomColor: theme.colors.divider }
    ]}>
      <Icon
        accessibilityLabel="Back" name="arrow-back"
        type="material"
        color={theme.colors.text}
        onPress={() => router.back()}
        style={styles.backIcon}
      />
      {isError ? (
        <AppText style={[styles.title, { color: theme.colors.error }]} numberOfLines={1}>
          Error loading batch
        </AppText>
      ) : (
        <>
          <AppText style={[styles.title, { color: theme.colors.text }]} numberOfLines={1}>
            {batch?.name || ''}
          </AppText>
          <View style={styles.actionContainer}>
            {isPending ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <MenuButton batch={batch!} />
            )}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    minHeight: 56, // Consistent height to prevent layout shifts
  },
  backIcon: {
    marginRight: 16,
  },
  title: {
    margin: 0,
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    lineHeight: 24, // Consistent line height
  },
  actionContainer: {
    height: 40, // Fixed height for spinner or MenuButton
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
