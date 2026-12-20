import { AuthBrand } from './AuthScreen';
import { useAppTheme } from '@/theme';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type FieldProps = TextInputProps & {
  label: string;
  error?: string;
  recovery?: boolean;
  ref?: React.Ref<TextInput>;
};

export function AuthField({ label, error, recovery, secureTextEntry, ref, ...props }: FieldProps) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <View>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
        {recovery && (
          <Pressable
            accessibilityRole="link"
            disabled={props.editable === false}
            hitSlop={10}
            onPress={() => router.push('/forgot-password')}
          >
            <Text style={[styles.link, { color: colors.primary }]}>Forgot password?</Text>
          </Pressable>
        )}
      </View>
      <View
        style={[
          styles.box,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.error : focused ? colors.primary : colors.outline,
          },
        ]}
      >
        <TextInput
          {...props}
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={secureTextEntry && !visible}
          onFocus={() => setFocused(true)}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[styles.input, { color: colors.text }]}
          selectionColor={colors.primary}
          placeholderTextColor={colors.muted}
        />
        {secureTextEntry && (
          <Pressable
            style={styles.toggle}
            accessibilityRole="button"
            accessibilityLabel={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            onPress={() => setVisible(!visible)}
          >
            <Text style={[styles.link, { color: colors.primary }]}>
              {visible ? 'Hide' : 'Show'}
            </Text>
          </Pressable>
        )}
      </View>
      {error && (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[styles.error, { color: colors.error }]}
        >
          {error}
        </Text>
      )}
    </View>
  );
}

type Props = {
  children: React.ReactNode;
  signup?: boolean;
  loading: boolean;
  submit: () => void;
};

export function AuthForm({ children, signup, loading, submit }: Props) {
  const { colors } = useAppTheme();
  const [typing, setTyping] = useState(Keyboard.isVisible());
  const scroll = React.useRef<ScrollView>(null);
  const content = React.useRef<View>(null);
  // The compact header changes field positions after native focus scrolling.
  function revealFocusedField() {
    const input = TextInput.State.currentlyFocusedInput();
    if (!typing || !input || !content.current) return;
    input.measureLayout(content.current, (_, y) => {
      scroll.current?.scrollTo({ y: Math.max(0, y - 48), animated: true });
    });
  }
  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setTyping(true),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const action = signup ? 'Create account' : 'Sign in';
  const button = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={action}
      accessibilityState={{ busy: loading, disabled: loading }}
      disabled={loading}
      onPress={submit}
      style={({ pressed }) => [
        styles.submit,
        { backgroundColor: colors.primary, opacity:pressed?0.8:1 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.onPrimary} />
      ) : (
        <Text style={[styles.submitText,{color:colors.onPrimary}]}>{action}</Text>
      )}
    </Pressable>
  );
  return (
    <KeyboardAvoidingView
      style={[styles.fill, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <SafeAreaView
        style={styles.fill}
        edges={typing ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      >
        <ScrollView
          ref={scroll}
          onContentSizeChange={revealFocusedField}
          onLayout={revealFocusedField}
          style={styles.fill}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
        >
          <View
            ref={content}
            collapsable={false}
            style={[styles.content, typing && styles.compact]}
          >
            {!typing && <AuthBrand />}
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: colors.text }, typing && styles.smallTitle]}
            >
              {signup ? 'Create your account' : 'Welcome back'}
            </Text>
            {children}
            {signup && (
              <Text style={[styles.legal, { color: colors.muted }]}>
                By signing up, you agree to our{' '}
                <Text
                  accessibilityRole="link"
                  style={{
                    color: colors.primary,
                    textDecorationLine: 'underline',
                  }}
                  onPress={() =>
                    Linking.openURL(
                      'https://www.termsfeed.com/live/0dfa48dd-24eb-4927-bf99-ed0ce4a24221',
                    )
                  }
                >
                  Terms
                </Text>{' '}
                and{' '}
                <Text
                  accessibilityRole="link"
                  style={{
                    color: colors.primary,
                    textDecorationLine: 'underline',
                  }}
                  onPress={() =>
                    Linking.openURL(
                      'https://www.termsfeed.com/live/6c669154-ffa8-4093-8f9b-3b8fafa6ede5',
                    )
                  }
                >
                  Privacy Policy
                </Text>
                .
              </Text>
            )}
            {!typing && button}
            <Pressable
              accessibilityRole="link"
              disabled={loading}
              style={styles.switch}
              onPress={() => router.replace(signup ? '/sign-in' : '/sign-up')}
            >
              <Text style={[styles.prompt, { color: colors.muted }]}>
                {signup ? 'Already have an account? ' : 'New to Batch Journal? '}
                <Text style={[styles.link, { color: colors.primary }]}>
                  {signup ? 'Sign in' : 'Create account'}
                </Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
        {typing && <View style={styles.dock}>{button}</View>}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center' },
  content: {
    width: '100%',
    maxWidth: 490,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
    gap: 18,
  },
  compact: { paddingVertical: 10, gap: 12 },
  title: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -1,
    marginBottom: 6,
  },
  smallTitle: { fontSize: 22, marginBottom: 0 },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 7,
  },
  label: { fontSize: 15, fontWeight: '600' },
  box: {
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    fontSize: 17,
    flex: 1,
    minHeight: 51,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  link: { fontSize: 15, fontWeight: '700' },
  toggle: { minHeight: 48, paddingHorizontal: 14, justifyContent: 'center' },
  error: { fontSize: 14, marginTop: 5 },
  legal: { fontSize: 14, lineHeight: 20 },
  submit: {
    borderRadius: 11,
    minHeight: 56,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { fontSize: 17, fontWeight: '700' },
  dock: {
    width: '100%',
    maxWidth: 490,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  switch: { minHeight: 46, justifyContent: 'center' },
  prompt: { fontSize: 15, textAlign: 'center' },
});
