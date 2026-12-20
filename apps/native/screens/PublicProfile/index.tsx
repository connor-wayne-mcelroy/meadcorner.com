import { getPublicProfile } from '@/api/profiles';
import { getResizedUrl } from '@/utils/imageUtils';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { Avatar } from '@/components/ui/Surfaces';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

export function PublicProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const theme = useAppTheme();

  const { data, isLoading, error } = useQuery({
    queryKey: ['public-profile', username],
    queryFn: () => getPublicProfile(username!),
    enabled: !!username,
  });

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <Icon name="error-outline" type="material" size={48} color={theme.colors.muted} />
        <AppText style={[styles.errorText, { color: theme.colors.muted }]}>Profile not found</AppText>
      </View>
    );
  }

  const { profile, batches } = data;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <FlatList
        data={batches}
        keyExtractor={(item) => `profile-batch-${item.batchId}`}
        ListHeaderComponent={
          <View style={styles.header}>
            {profile.avatarUrl ? (
              <Avatar
                size={96}
                source={{ uri: profile.avatarUrl }}
                style={{ marginBottom: 12 }}
              />
            ) : (
              <Avatar
                size={96}
                title={(profile.displayName ?? profile.username).charAt(0).toUpperCase()}
                style={{ backgroundColor: theme.colors.faint, marginBottom: 12 }}
                titleStyle={{ fontSize: 36 }}
              />
            )}
            <AppText style={[styles.displayName, { color: theme.colors.text }]}>
              {profile.displayName ?? `@${profile.username}`}
            </AppText>
            <AppText style={[styles.username, { color: theme.colors.muted }]}>
              @{profile.username}
            </AppText>
            {profile.bio && (
              <AppText style={[styles.bio, { color: theme.colors.text }]}>{profile.bio}</AppText>
            )}
            <AppText style={[styles.batchHeader, { color: theme.colors.text }]}>
              Public batches ({batches.length})
            </AppText>
          </View>
        }
        ListEmptyComponent={
          <View style={[styles.center, { padding: 24 }]}>
            <AppText style={[styles.emptyText, { color: theme.colors.muted }]}>
              No shared batches yet.
            </AppText>
          </View>
        }
        renderItem={({ item }) => {
          const target = `/(app)/community/${item.batchId}/recipe` as const;
          return (
            <Pressable
              onPress={() => router.push(target)}
              style={({ pressed }) => [
                styles.card, { borderColor: theme.colors.divider, opacity: pressed ? 0.8 : 1},
              ]}
            >
              {item.latestPhotoUrl ? (
                <Image
                  source={{ uri: getResizedUrl(item.latestPhotoUrl, 1080) }}
                  style={styles.cardImage}
                  contentFit="cover"
                />
              ) : (
                <View style={[styles.cardImage, { backgroundColor: theme.colors.subtle }]} />
              )}
              <View style={styles.cardBody}>
                <AppText style={[styles.cardTitle, { color: theme.colors.text }]} numberOfLines={1}>
                  {item.name}
                </AppText>
                {item.description && (
                  <AppText
                    style={[styles.cardDescription, { color: theme.colors.muted }]}
                    numberOfLines={2}
                  >
                    {item.description}
                  </AppText>
                )}
                <View style={styles.cardMeta}>
                  <Icon name="favorite" type="material" size={14} color={theme.colors.muted} />
                  <AppText style={[styles.cardMetaText, { color: theme.colors.muted }]}>
                    {item.likeCount}
                  </AppText>
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  displayName: {
    fontSize: 22,
    fontWeight: '700',
  },
  username: {
    fontSize: 14,
    marginTop: 2,
  },
  bio: {
    fontSize: 15,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 22,
  },
  batchHeader: {
    fontSize: 16,
    fontWeight: '600',
    alignSelf: 'flex-start',
    marginTop: 24,
  },
  card: { flexDirection: 'row', marginHorizontal: 16, marginVertical: 6, paddingVertical: 14, borderBottomWidth: 1 },
  cardImage: {
    width: 96,
    height: 96,
  },
  cardBody: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  cardDescription: {
    fontSize: 13,
    marginTop: 2,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  cardMetaText: {
    fontSize: 13,
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
});
