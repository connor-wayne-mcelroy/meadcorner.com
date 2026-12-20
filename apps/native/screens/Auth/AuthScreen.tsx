import { sandbox } from '@/runtime';
import { useAppTheme } from '@/theme';
import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function AuthBrand() {
  const { colors } = useAppTheme();
  return (
    <>
      <View style={styles.brand}>
        <Text style={[styles.name, { color: colors.text }]}>Batch Journal</Text>
      </View>
      {sandbox && (
        <Text style={{ color: colors.muted, marginBottom: 12 }}>
          Local sandbox · Use alex@example.test or sam@example.test with password local-only
        </Text>
      )}
    </>
  );
}

export function AuthScreen({ children }: { children: React.ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.fill, { backgroundColor: colors.background }]}
    >
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.form}>
            <AuthBrand />
            {children}
          </View>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  form: { width: '100%', maxWidth: 490, paddingHorizontal: 24, paddingVertical: 28 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  name: {
    letterSpacing: -0.7,
    fontSize: 24,
    fontWeight: 'bold',
    flexShrink: 1,
  },
});
