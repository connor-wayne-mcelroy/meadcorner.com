import { PageHeader } from '@/components/ui/PageHeader';
import { useAppTheme } from '@/theme';
import { Stack } from 'expo-router';
import React from 'react';

export default function CommunityLayout() {
  const theme = useAppTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerTintColor: theme.colors.text,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          header: () => <PageHeader title="Community" />,
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          headerShown: true,
        }}
      />
    </Stack>
  );
}
