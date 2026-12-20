import { useAuthContext } from '@/hooks/useAuthContext';
import { forgotPasswordSchema, type ForgotPasswordData } from '@/schemas/auth';
import { AuthScreen } from '@/screens/Auth/AuthScreen';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { FormField } from '@/components/ui/Fields';
import { ActionButton } from '@/components/ui/Actions';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, StyleSheet } from 'react-native';

export function ForgotPasswordScreen() {
  const theme = useAppTheme();
  const { sendPasswordReset } = useAuthContext();
  const [isLoading, setIsLoading] = useState(false);

  const methods = useForm<ForgotPasswordData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const handleSendResetEmail = methods.handleSubmit(async (data) => {
    try {
      setIsLoading(true);
      await sendPasswordReset(data.email);
      Alert.alert(
        'Reset Email Sent',
        'If an account with that email exists, you will receive a password reset link shortly.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/sign-in'),
          },
        ]
      );
    } catch {
      // Don't show specific error messages for security reasons
      Alert.alert(
        'Reset Email Sent',
        'If an account with that email exists, you will receive a password reset link shortly.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/sign-in'),
          },
        ]
      );
    } finally {
      setIsLoading(false);
    }
  });

  return (
    <AuthScreen>
      <AppText variant="heading" style={[styles.title, { color: theme.colors.text }]}>
        Reset password
      </AppText>
      <AppText style={[styles.subtitle, { color: theme.colors.muted }]}>
        Enter your email address and we&apos;ll send you a link to reset your password.
      </AppText>

      <Controller
        name="email"
        control={methods.control}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <FormField
            label="Email"
            returnKeyType="send"
            onSubmitEditing={handleSendResetEmail}
            value={value}
            onChangeText={onChange}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            leftIcon={{ type: 'material', name: 'email', color: theme.colors.primary }}
            disabled={isLoading}
            error={error?.message}
            style={{ color: theme.colors.muted }}
          />
        )}
      />

      <ActionButton
        title="Send reset email"
        onPress={handleSendResetEmail}
        buttonStyle={styles.button}
        containerStyle={styles.buttonContainer}
        loading={isLoading}
        disabled={isLoading}
      />

      <ActionButton
        title="Back to sign in"
        variant="clear"
        titleStyle={{ color: theme.colors.primary }}
        onPress={() => router.replace('/sign-in')}
        disabled={isLoading}
      />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  title: {
    textAlign: 'left',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'left',
    marginBottom: 24,
    lineHeight: 21,
  },
  buttonContainer: {
    marginTop: 20,
    width: '100%',
  },
  button: {
    borderRadius: 14,
    paddingVertical: 12,
  },
});
