import { useAppTheme } from '@/theme';
import { Avatar } from '@/components/ui/Surfaces';
import { AppText } from '@/components/ui/Typography';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

export interface OwnerBadgeProps {
  owner: {
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
  } | null;
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

export function OwnerBadge({ owner, size = 'sm', style }: OwnerBadgeProps) {
  const theme = useAppTheme();
  const avatarSize = size === 'sm' ? 24 : 36;
  const fontSize = size === 'sm' ? 13 : 15;

  if (!owner) {
    return (
      <View style={[styles.row, style]}>
        <Avatar
          size={avatarSize}
          title="?"
          style={{ backgroundColor: theme.colors.subtle }}
          titleStyle={{ fontSize: fontSize - 2, color: theme.colors.muted }}
        />
        <AppText
          style={{
            fontSize,
            color: theme.colors.muted,
            fontStyle: 'italic',
          }}
        >
          Anonymous brewer
        </AppText>
      </View>
    );
  }

  const label = owner.displayName ?? `@${owner.username}`;
  const initial = label.charAt(0).toUpperCase();

  return (
    <Pressable
      onPress={() => router.push(`/(app)/profile/${owner.username}`)}
      style={({ pressed }) => [styles.row, style, { opacity: pressed ? 0.6 : 1 }]}
      accessibilityRole="link"
      accessibilityLabel={`View ${label}'s profile`}
    >
      {owner.avatarUrl ? (
        <Avatar
          size={avatarSize}
          source={{ uri: owner.avatarUrl }}
        />
      ) : (
        <Avatar
          size={avatarSize}
          title={initial}
          style={{ backgroundColor: theme.colors.subtle }}
          titleStyle={{ fontSize: fontSize - 2 }}
        />
      )}
      <AppText
        style={{
          fontSize,
          color: theme.colors.text,
          fontWeight: '500',
        }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
