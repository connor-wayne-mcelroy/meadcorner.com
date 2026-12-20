import { usePublicBatchVisit } from '@/hooks/usePublicBatch';
import { PublicBatchDetailsHeader } from '@/components/PublicBatchDetailsHeader';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAppTheme } from '@/theme';
import { Tabs, useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useEffect } from 'react';

export default function PublicBatchTabsLayout() {
  const theme = useAppTheme();

  const { id } = useLocalSearchParams<{ id?: string }>();
  const navigation = useNavigation();
  usePublicBatchVisit(Number(id));

  useEffect(() => {
    if (id) {
      navigation.setOptions({
        header: () => <PublicBatchDetailsHeader batchId={parseInt(id, 10)} />,
      });
    }
  }, [id, navigation]);

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.text,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerShown: false,
      }}
      initialRouteName="recipe"
    >
      <Tabs.Screen
        name="recipe"
        options={{
          title: 'Recipe',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="space-dashboard" size={size} color={color} />
          ),
        }}
        initialParams={{ id }}
      />
      <Tabs.Screen
        name="index"
        options={{
          title: 'Journal',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="auto-stories" size={size} color={color} />
          ),
        }}
        initialParams={{ id }}
      />
      <Tabs.Screen
        name="comments"
        options={{
          title: 'Comments',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="chat-bubble-outline" size={size} color={color} />
          ),
        }}
        initialParams={{ id }}
      />
    </Tabs>
  );
}
