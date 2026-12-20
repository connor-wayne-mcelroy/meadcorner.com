import { CustomBatchDetailsHeader } from '@/components/CustomBatchDetailsHeader';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAppTheme } from '@/theme';
import { Tabs, useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useEffect } from 'react';

export default function BatchTabsLayout() {
  const theme = useAppTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const navigation = useNavigation();
  
  useEffect(() => {
    if (id) {
      navigation.setOptions({
        header: () => (
          <CustomBatchDetailsHeader batchId={parseInt(id, 10)} />
        ),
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
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Journal',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="auto-stories" size={size} color={color} />
          ),
          headerShown: false,
        }}
        initialParams={{ id }}
      />
      <Tabs.Screen
        name="recipe"
        options={{
          title: 'Recipe',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="space-dashboard" size={size} color={color} />
          ),
          headerShown: false,
        }}
        initialParams={{ id }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: 'Insights',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="insights" size={size} color={color} />
          ),
          headerShown: false,
        }}
        initialParams={{ id }}
      />
    </Tabs>
  );
}
