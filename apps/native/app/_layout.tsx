import { queryClient } from '@/api/client';
import { useAuthContext } from '@/hooks/useAuthContext';
import { AuthContextProvider } from '@/providers/AuthProvider';
import { ErrorProvider } from '@/providers/ErrorProvider';
import { ThemeContextProvider } from '@/contexts/ThemeContext';
import { SplashScreenController } from '@/splash';
import { useAppTheme } from '@/theme';
import { focusManager, QueryClientProvider } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { AppState, Platform, type AppStateStatus } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// React Query refetches stale queries when the window regains focus, but on
// native it has no window events to listen to: tell it when the app comes back
// to the foreground. Only queries given a finite staleTime are affected, since
// the app-wide default is Infinity. On web it already listens for visibility.
function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== 'web') {
    focusManager.setFocused(status === 'active');
  }
}

export default function Root() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', onAppStateChange);
    return () => subscription.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeContextProvider>
          <AuthContextProvider>
            <ErrorProvider>
              <SplashScreenController />
              <RootNavigator />
            </ErrorProvider>
          </AuthContextProvider>
        </ThemeContextProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { user } = useAuthContext();
  const { mode } = useAppTheme();

  return (
    <>
      <Stack key={user?.uid ?? 'signed-out'}>
        <Stack.Protected guard={!!user && user.emailVerified}>
          <Stack.Screen name="(app)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!!user && !user.emailVerified}>
          <Stack.Screen name="verify-email" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
          <Stack.Screen name="sign-up" options={{ headerShown: false }} />
          <Stack.Screen name="forgot-password" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
    </>
  );
}
