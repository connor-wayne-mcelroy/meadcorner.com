import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePublicBatch } from '@/hooks/usePublicBatch';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { router } from 'expo-router';
import React from 'react';
import { Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { getBatchShareUrl } from '../CustomBatchDetailsHeader/utils';

export function PublicBatchDetailsHeader({ batchId }: { batchId: number }) {
  const theme = useAppTheme();
  const insets=useSafeAreaInsets();
  const { data: publicBatch } = usePublicBatch(batchId);

  const handleShare = async () => {
    if (!publicBatch) return;

    try {
      const shareUrl = getBatchShareUrl(publicBatch.batch.id.toString());
      await Share.share({
        message: `Check out this mead batch: ${publicBatch?.batch.name || 'Untitled'}\n${shareUrl}`,
        title: `Share ${publicBatch?.batch.name || 'Batch'}`,
      });
    } catch (error) {
      console.error('Error sharing batch:', error);
    }
  };

  return (
    <View style={[
      styles.header,
      { paddingTop:insets.top+8, backgroundColor: theme.colors.background, borderBottomColor: theme.colors.divider }
    ]}>
      <TouchableOpacity
        onPress={() => router.back()}
        style={styles.backButton}
      >
        <Icon
          accessibilityLabel="Back" name="arrow-back"
          type="material"
          color={theme.colors.text}
          style={styles.backIcon}
        />
      </TouchableOpacity>
      <AppText style={[styles.title, { color: theme.colors.text }]} numberOfLines={1}>
        {publicBatch?.batch.name || ''}
      </AppText>
      <TouchableOpacity
        onPress={handleShare}
        style={styles.shareButton}
      >
        <Icon
          name="share"
          type="material"
          color={theme.colors.primary}
          size={24}
        />
      </TouchableOpacity>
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
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  backIcon: {
    marginRight: 0,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
    margin: 0,
  },
  shareButton: {
    padding: 8,
    marginRight: -8,
  },
});
