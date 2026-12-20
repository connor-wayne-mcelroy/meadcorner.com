import { isAxiosError } from 'axios';
import React from 'react';
import { Alert, Platform } from 'react-native';
import { ErrorContext } from '@/contexts/ErrorContext';

export const ErrorProvider = ({ children }: { children: React.ReactNode }) => {
  const handleError = (error: unknown) => {
    let message = 'An unexpected error occurred';

    if (isAxiosError(error)) {
      const status = error.response?.status;
      if (status === 401 || status === 403) {
        message = 'You are not authorized. Please sign in.';
      } else if (status === 404) {
        message = 'Requested resource not found.';
      } else if (status && status >= 500) {
        message = 'Server error. Please try again later.';
      } else if (typeof error.response?.data?.message === 'string') {
        message = error.response.data.message;
      } else if (typeof error.message === 'string') {
        message = error.message;
      }
    } else if (error instanceof Error) {
      message = error.message;
    }

    // React Native Web's Alert.alert does nothing, so the web build would
    // fail silently. Use the browser's dialog there.
    if (Platform.OS === 'web') {
      window.alert(message);
      return;
    }
    Alert.alert('Error', message);
  };

  return <ErrorContext.Provider value={handleError}>{children}</ErrorContext.Provider>;
};
