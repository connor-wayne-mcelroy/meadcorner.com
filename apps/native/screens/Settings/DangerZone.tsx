import { Section } from '@/components/ui/Surfaces';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import React from 'react';
import { Alert } from 'react-native';
import { useDeleteAccount } from './useDeleteAccount';

export function DangerZone() {
  const deleteAccountMutation = useDeleteAccount();

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently lost.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteAccountMutation.mutate();
          },
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <Section>
      <AppText variant="title">Delete account</AppText>
      <AppText variant="caption" style={{ marginVertical: 10 }}>
        Permanently delete your account and all its data. This cannot be undone.
      </AppText>
      <ActionButton
        title="Delete account"
        color="error"
        variant="outline"
        loading={deleteAccountMutation.isPending}
        onPress={handleDeleteAccount}
      />
    </Section>
  );
}
