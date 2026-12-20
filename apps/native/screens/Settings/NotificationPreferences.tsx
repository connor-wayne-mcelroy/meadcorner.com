import { PreferenceSwitch } from '@/components/ui/Actions';
import { useMe } from '@/hooks/useMe';
import { useAppTheme } from '@/theme';
import { Section } from '@/components/ui/Surfaces';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { Alert, StyleSheet, View } from 'react-native';
import { useUpdateMe } from './useUpdateMe';

export function NotificationPreferences() {
  const theme = useAppTheme();
  const { data: me } = useMe();
  const updateMeMutation = useUpdateMe();

  const likesEnabled = me?.emailLikesEnabled ?? true;
  const commentsEnabled = me?.emailCommentsEnabled ?? true;

  const update = (patch: { emailLikesEnabled?: boolean; emailCommentsEnabled?: boolean }) => {
    updateMeMutation.mutate(patch, {
      onError: () =>
        Alert.alert('Error', 'Failed to update notification preference. Please try again.'),
    });
  };

  return (
    <Section>
      <View style={styles.header}>
        <Icon
          name="notifications-active"
          type="material"
          size={20}
          color={theme.colors.primary}
          style={styles.icon}
        />
        <AppText style={[styles.title, { color: theme.colors.text }]}>Email notifications</AppText>
        {updateMeMutation.isPending && (
          <Icon
            name="sync"
            type="material"
            size={16}
            color={theme.colors.primary}
            style={styles.loadingIcon}
          />
        )}
      </View>

      <View style={styles.row}>
        <AppText style={[styles.rowLabel, { color: theme.colors.text }]}>
          Likes on my recipes
        </AppText>
        <PreferenceSwitch
          accessibilityLabel="Email me about recipe likes"
          testID="email-likes-switch"
          value={likesEnabled}
          onValueChange={(next) => update({ emailLikesEnabled: next })}
          disabled={!me || updateMeMutation.isPending}
        />
      </View>

      <View style={[styles.row, styles.rowSpacing]}>
        <AppText style={[styles.rowLabel, { color: theme.colors.text }]}>
          Comments on my recipes
        </AppText>
        <PreferenceSwitch
          accessibilityLabel="Email me about recipe comments"
          testID="email-comments-switch"
          value={commentsEnabled}
          onValueChange={(next) => update({ emailCommentsEnabled: next })}
          disabled={!me || updateMeMutation.isPending}
        />
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  icon: {
    marginRight: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
  },
  loadingIcon: {
    marginLeft: 8,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowSpacing: {
    marginTop: 8,
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
  },
});
