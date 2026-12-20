import { useAppTheme } from '@/theme';
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Icon, adornment, type Adornment } from './Icon';

type FieldProps = TextInputProps & {
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  leftIcon?: Adornment;
  rightIcon?: Adornment;
  labelStyle?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  frameStyle?: StyleProp<ViewStyle>;
  hintStyle?: StyleProp<TextStyle>;
};

export function FormField({
  label,
  error,
  hint,
  disabled,
  editable,
  leftIcon,
  rightIcon,
  labelStyle,
  containerStyle,
  frameStyle,
  style,
  hintStyle,
  onFocus,
  onBlur,
  ...props
}: FieldProps) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.container, containerStyle]}>
      {!!label && <Text style={[styles.label, { color: colors.text }, labelStyle]}>{label}</Text>}
      <View
        style={[
          styles.frame,
          { backgroundColor: colors.surface, borderColor: colors.outline },
          frameStyle,
          focused && { borderColor: colors.primary },
          !!error && { borderColor: colors.error },
          disabled && { opacity: 0.6 },
        ]}
      >
        {adornment(leftIcon)}
        <TextInput
          accessibilityLabel={label ?? props.placeholder}
          accessibilityHint={error || hint}
          placeholderTextColor={colors.muted}
          selectionColor={colors.primary}
          {...props}
          editable={!disabled && editable !== false}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, { color: colors.text }, props.multiline && styles.multiline, style]}
        />
        {adornment(rightIcon)}
      </View>
      {!!hint && !error && (
        <Text style={[styles.error, { color: colors.muted }, hintStyle]}>{hint}</Text>
      )}
      {!!error && (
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

type SearchProps = Pick<FieldProps, 'placeholder' | 'containerStyle' | 'frameStyle'> & {
  value: string;
  onChangeText: (value: string) => void;
};
export function SearchField({ value, onChangeText, containerStyle, ...props }: SearchProps) {
  const { colors } = useAppTheme();
  return (
    <FormField
      {...props}
      containerStyle={[{ marginBottom: 0 }, containerStyle]}
      value={value}
      onChangeText={onChangeText}
      returnKeyType="search"
      autoCorrect={false}
      autoCapitalize="none"
      leftIcon={<Icon name="search" color={colors.muted} size={22} />}
      rightIcon={
        value ? (
          <Icon
            name="cancel"
            color={colors.muted}
            size={21}
            accessibilityLabel="Clear search"
            onPress={() => onChangeText('')}
          />
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 14 },
  label: { fontWeight: '600', fontSize: 15, marginBottom: 6 },
  frame: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  input: { flex: 1, minHeight: 46, fontSize: 16, paddingHorizontal: 0, paddingVertical: 10 },
  multiline: { minHeight: 86, textAlignVertical: 'top' },
  error: { marginTop: 5, fontSize: 14 },
});
