import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Switch,
  type SwitchProps,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useAppTheme } from '@/theme';
import { Icon, adornment, type Adornment } from './Icon';

type ActionProps = Pick<PressableProps, 'onPress' | 'disabled' | 'accessibilityLabel'> & {
  title?: string;
  variant?: 'solid' | 'outline' | 'clear';
  color?: 'primary' | 'error';
  loading?: boolean;
  icon?: Adornment;
  iconRight?: boolean;
  compact?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  buttonStyle?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
};

export function ActionButton({
  title,
  variant = 'solid',
  color = 'primary',
  loading,
  disabled,
  icon,
  iconRight,
  compact,
  containerStyle,
  buttonStyle,
  titleStyle,
  accessibilityLabel,
  onPress,
}: ActionProps) {
  const { colors } = useAppTheme();
  const inactive = !!(disabled || loading);
  const fill = variant === 'solid';
  const tint = colors[color];
  const primary = fill && color === 'primary';
  const label = inactive
    ? colors.buttonDisabledText
    : primary
      ? colors.onPrimary
      : fill
        ? colors.surface
        : tint;
  const glyph = adornment(icon);
  return (
    <View style={containerStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? (title || undefined)}
        accessibilityState={{ disabled: inactive, busy: !!loading }}
        disabled={inactive}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          compact && styles.compact,
          !title && { paddingHorizontal: 6 },
          fill && { backgroundColor: tint },
          variant === 'outline' && { borderWidth: 1, borderColor: tint },
          buttonStyle,
          inactive && fill && { backgroundColor: colors.buttonDisabled },
          pressed && { opacity: 0.72 },
        ]}
      >
        {loading ? (
          <ActivityIndicator color={colors.muted} />
        ) : (
          <>
            {!iconRight && glyph}
            {!!title && (
              <Text
                style={[
                  styles.title,
                  { fontSize: compact ? 14 : 16, color: label },
                  titleStyle,
                  inactive && { color: label },
                ]}
              >
                {title}
              </Text>
            )}
            {iconRight && glyph}
          </>
        )}
      </Pressable>
    </View>
  );
}

type SegmentProps = {
  buttons: readonly string[];
  selectedIndex: number;
  onPress: (index: number) => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};
export function SegmentedControl({
  buttons,
  selectedIndex,
  onPress,
  disabled,
  style,
}: SegmentProps) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.group, { backgroundColor: colors.subtle }, style]}>
      {buttons.map((label, i) => {
        const selected = i === selectedIndex;
        return (
          <Pressable
            key={label}
            accessibilityRole="radio"
            disabled={disabled}
            accessibilityState={{ checked: selected, disabled: !!disabled }}
            onPress={() => onPress(i)}
            style={({ pressed }) => [
              styles.option,
              selected && { backgroundColor: colors.primary },
              { opacity: disabled || pressed ? 0.55 : 1 },
            ]}
          >
            <Text style={[styles.title, { color: selected ? colors.onPrimary : colors.text }]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type CheckboxProps = Pick<PressableProps, 'onPress' | 'disabled' | 'accessibilityLabel'> & {
  checked: boolean;
  title?: string;
  size?: number;
  textStyle?: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
};
export function Checkbox({
  checked,
  disabled,
  title,
  size,
  textStyle,
  style,
  ...props
}: CheckboxProps) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      {...props}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
      hitSlop={6}
      style={[styles.check, style, disabled && { opacity: 0.55 }]}
    >
      <Icon
        name={checked ? 'check-box' : 'check-box-outline-blank'}
        color={checked ? colors.primary : colors.muted}
        size={size}
      />
      {!!title && <Text style={[{ color: colors.text, flexShrink: 1 }, textStyle]}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 11,
    gap: 5,
  },
  compact: { minHeight: 36, paddingVertical: 7, paddingHorizontal: 10 },
  title: { textAlign: 'center', fontWeight: '600', flexShrink: 1 },
  group: { flexDirection: 'row', padding: 3, borderRadius: 10, minHeight: 42 },
  option: {
    flex: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
  },
  check: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 },
});

export function PreferenceSwitch(props: SwitchProps) {
  const { colors } = useAppTheme();
  return (
    <Switch
      trackColor={{
        false: colors.outline,
        true: Platform.OS === 'ios' ? colors.primary : colors.primary + '80',
      }}
      thumbColor={
        Platform.OS === 'android' ? (props.value ? colors.primary : colors.surface) : undefined
      }
      {...props}
    />
  );
}
