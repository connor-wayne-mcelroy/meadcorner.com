import { useAuthContext } from '@/hooks/useAuthContext';
import { AuthScreen } from '@/screens/Auth/AuthScreen';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import { router } from 'expo-router';
import { sendEmailVerification } from 'firebase/auth';
import { useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';

export function VerifyEmailScreen() {
  const theme = useAppTheme();
  const { user, signOut, refreshUser } = useAuthContext();
  const [checking, setChecking] = useState(false);
  const [sent, setSent] = useState(false);

  if (!user) {
    return null;
  }

  const handleCheckVerification = async () => {
    setChecking(true);
    try {
      await refreshUser();
    } catch {
      Alert.alert('Error', 'Failed to check verification status. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  const handleResendEmail = async () => {
    try {
      await sendEmailVerification(user);
      setSent(true);
      Alert.alert('Email Sent', 'Verification email has been sent to your inbox.');
    } catch {
      Alert.alert('Error', 'Failed to send verification email. Please try again.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace('/sign-in');
    } catch {
      Alert.alert('Error', 'Failed to sign out. Please try again.');
    }
  };

  return (
    <AuthScreen>
      <View style={styles.content}>
        <AppText variant="heading" style={[styles.title, { color: theme.colors.primary }]}>
          Verify Your Email
        </AppText>

        <AppText style={styles.description}>
          We have sent a verification link to{' '}
          <AppText style={[styles.email, { color: theme.colors.primary }]}>{user.email}</AppText>
        </AppText>

        <AppText style={[styles.instruction, { color: theme.colors.muted }]}>
          Please check your inbox and verify your email address.
        </AppText>

        <AppText style={[styles.contact, { color: theme.colors.muted }]}>
          Having trouble? Contact me at:{'\n'}
          <AppText
            style={[styles.contactEmail, { color: theme.colors.primary }]}
            onPress={() => Linking.openURL('mailto:support@journal.example.test')}
          >
            support@journal.example.test
          </AppText>
        </AppText>

        <ActionButton
          title={checking ? 'Checking...' : 'I have verified my email'}
          onPress={handleCheckVerification}
          buttonStyle={styles.primaryButton}
          containerStyle={styles.buttonContainer}
          loading={checking}
          disabled={checking}
        />

        <ActionButton
          title={sent ? 'Email Sent' : 'Resend Email'}
          onPress={handleResendEmail}
          buttonStyle={[styles.secondaryButton, { backgroundColor: theme.colors.subtle }]}
          containerStyle={styles.buttonContainer}
          disabled={sent}
          titleStyle={{ color: theme.colors.text }}
        />

        <ActionButton
          title="Sign Out"
          variant="clear"
          titleStyle={{ color: theme.colors.primary }}
          onPress={handleSignOut}
          containerStyle={styles.buttonContainer}
        />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    width: '100%',
  },
  title: {
    marginBottom: 20,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 24,
  },
  email: {
    fontWeight: 'bold',
  },
  instruction: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 20,
  },
  contact: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 20,
  },
  contactEmail: {
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  buttonContainer: {
    marginTop: 10,
    width: '100%',
  },
  primaryButton: {
    borderRadius: 8,
    paddingVertical: 12,
  },
  secondaryButton: {
    borderRadius: 8,
    paddingVertical: 12,
  },
});
