import { useAppTheme } from '@/theme';
import { Stack } from 'expo-router';
import React from 'react';

export default function ProfileLayout() {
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
        name="[username]"
        options={{
          headerTitle: 'Profile',
        }}
      />
    </Stack>
  );
}
