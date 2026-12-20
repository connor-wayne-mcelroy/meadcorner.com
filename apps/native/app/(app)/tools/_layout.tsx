import { PageHeader } from '@/components/ui/PageHeader';
import { useAppTheme } from '@/theme';
import { Stack } from 'expo-router';
import React from 'react';

export default function ToolsLayout() {
  const theme = useAppTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '700' },
        headerTintColor: theme.colors.text,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Brewing tools',
          header: () => <PageHeader title="Brewing tools" />,
        }}
      />
      <Stack.Screen
        name="abv-calculator"
        options={{
          title: 'ABV calculator',
        }}
      />
      <Stack.Screen
        name="brix-calculator"
        options={{
          title: 'Brix converter',
        }}
      />
      <Stack.Screen
        name="backsweetening-calculator"
        options={{
          title: 'Backsweetening',
        }}
      />
      <Stack.Screen
        name="tosna30-calculator"
        options={{
          title: 'TOSNA 3.0',
        }}
      />
      <Stack.Screen
        name="refractometer-correction-calculator"
        options={{
          title: 'Refractometer correction',
        }}
      />
      <Stack.Screen
        name="og-calculator"
        options={{
          title: 'OG estimator',
        }}
      />
      <Stack.Screen
        name="fortification-calculator"
        options={{
          title: 'Fortification',
        }}
      />
      <Stack.Screen name="step-feed-calculator" options={{ title: 'Step feed planner' }} />
    </Stack>
  );
}
