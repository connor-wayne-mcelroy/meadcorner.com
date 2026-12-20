import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useMe } from '@/hooks/useMe';

const DISMISS_KEY_PREFIX = '@mead_corner_profile_banner_dismissed_at:';
const DISMISS_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

function keyFor(userId: string): string {
  return DISMISS_KEY_PREFIX + userId;
}

export function SetUpProfileBanner() {
  const theme = useAppTheme();
  const { data: user } = useMe();
  const userId = user ? (user as { id: string }).id : null;
  const isProfilePublic = user
    ? !!(user as { isProfilePublic?: boolean }).isProfilePublic
    : false;
  const [dismissedRecently, setDismissedRecently] = useState<boolean | null>(null);

  useEffect(() => {
    if (!userId) {
      setDismissedRecently(null);
      return;
    }
    let mounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(keyFor(userId));
        if (!mounted) return;
        if (!raw) {
          setDismissedRecently(false);
          return;
        }
        const ts = Number(raw);
        setDismissedRecently(Number.isFinite(ts) && Date.now() - ts < DISMISS_WINDOW_MS);
      } catch {
        if (mounted) setDismissedRecently(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [userId]);

  useEffect(() => {
    if (userId && isProfilePublic) {
      AsyncStorage.removeItem(keyFor(userId)).catch(() => {});
    }
  }, [userId, isProfilePublic]);

  if (!user || !userId) return null;
  if (isProfilePublic) return null;
  if (dismissedRecently !== false) return null;

  const handleDismiss = async () => {
    try {
      await AsyncStorage.setItem(keyFor(userId), String(Date.now()));
    } catch {
      // best-effort
    }
    setDismissedRecently(true);
  };

  const handleSetUp = () => {
    router.push('/(app)/settings');
  };

  return (
    <View
      style={[
        styles.container, { borderColor: theme.colors.divider },
      ]}
    >
      <View style={styles.headerRow}>
        <View
          style={[styles.iconChip, { backgroundColor: theme.colors.primary }]}
        >
          <Icon
            name="person-add-alt"
            type="material"
            size={20}
            color={theme.colors.surface}
          />
        </View>
        <AppText variant="title" style={[styles.title, { color: theme.colors.text }]}>
          Get credit for your brews
        </AppText>
        <Pressable
          onPress={handleDismiss}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
          style={({ pressed }) => [styles.closeButton, { opacity: pressed ? 0.4 : 0.7 }]}
        >
          <Icon name="close" type="material" size={22} color={theme.colors.muted} />
        </Pressable>
      </View>
      <AppText style={[styles.subtitle, { color: theme.colors.muted }]}>
        Set up your public profile so other brewers can see your name on shared batches.
      </AppText>
      <ActionButton
        title="Set up profile"
        onPress={handleSetUp}
        buttonStyle={styles.cta}
        titleStyle={styles.ctaText}
        containerStyle={styles.ctaContainer}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginHorizontal: 12, paddingVertical: 14, borderBottomWidth: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButton: {
    marginLeft: 'auto',
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 19,
  },
  ctaContainer: {
    marginTop: 14,
    alignSelf: 'flex-start',
  },
  cta: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
  },
  ctaText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
