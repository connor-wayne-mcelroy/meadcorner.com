import { Icon } from '@/components/ui/Icon';
import { useAuthContext } from '@/hooks/useAuthContext';
import { useAppTheme } from '@/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChangeEmail } from './ChangeEmail';

export function AccountInfo() {
  const theme = useAppTheme();
  const { user } = useAuthContext();

  if (!user?.email) {
    return null;
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <View style={[styles.container, { borderColor: theme.colors.divider }]}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Icon name="person-outline" color={theme.colors.primary} size={20} />
        </View>
        <Text style={[styles.title, { color: theme.colors.text }]}>Account</Text>
      </View>

      <View style={styles.details}>
        <View style={styles.infoRow}>
          <View style={styles.labelContainer}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Email Address</Text>
          </View>
        </View>
        <View style={styles.emailContainer}>
          <Text style={[styles.email, { color: theme.colors.primary }]}>{user.email}</Text>
        </View>

        <ChangeEmail />

        <View style={[styles.separator, { backgroundColor: theme.colors.subtle }]} />

        <View style={styles.infoRow}>
          <View style={styles.labelContainer}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Email verification</Text>
          </View>
          <View style={styles.valueContainer}>
            <View
              style={[
                styles.statusBadge,
                user.emailVerified
                  ? [styles.verifiedBadge, { backgroundColor: theme.colors.success }]
                  : [styles.unverifiedBadge, { backgroundColor: theme.colors.subtle }],
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  user.emailVerified
                    ? [styles.verifiedText, { color: theme.colors.surface }]
                    : [styles.unverifiedText, { color: theme.colors.muted }],
                ]}
              >
                {user.emailVerified ? 'Verified' : 'Unverified'}
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.separator, { backgroundColor: theme.colors.subtle }]} />

        <View style={styles.infoRow}>
          <View style={styles.labelContainer}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Member since</Text>
          </View>
          <View style={styles.valueContainer}>
            <Text style={[styles.dateText, { color: theme.colors.muted }]}>
              {user.metadata.creationTime ? formatDate(user.metadata.creationTime) : 'Unknown'}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 16, borderBottomWidth: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  title: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
  },
  details: { gap: 4 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  labelContainer: {
    flex: 1,
    marginRight: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },

  valueContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  emailContainer: {
    marginTop: 4,
  },
  email: {
    fontSize: 15,
    fontWeight: '500',
  },
  dateText: {
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'right',
  },
  separator: {
    height: 1,
    marginVertical: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    minWidth: 80,
    alignItems: 'center',
  },
  verifiedBadge: {
    // backgroundColor moved to component
  },
  unverifiedBadge: {
    // backgroundColor moved to component
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  verifiedText: {
    // color moved to component
  },
  unverifiedText: {
    // color moved to component
  },
});
