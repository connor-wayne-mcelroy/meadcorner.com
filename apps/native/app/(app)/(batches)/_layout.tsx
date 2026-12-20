import { useAppTheme } from '@/theme';
import { Stack } from 'expo-router';
import React from 'react';

export default function Layout() {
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
          title: 'Batches',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          title: 'Batch Details',
        }}
      />
    </Stack>
  );
}

