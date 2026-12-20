import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { useAppTheme } from '@/theme';
import { Icon } from './Icon';
import { AppText } from './Typography';

export function Section({ style, ...props }: ViewProps) {
  const { colors } = useAppTheme();
  return <View {...props} style={[styles.section, { borderBottomColor: colors.divider }, style]} />;
}
export function SectionTitle({ style, ...props }: TextProps) {
  return <AppText accessibilityRole="header" {...props} style={[styles.heading, style]} />;
}
export function Divider() {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.divider,
        marginVertical: 12,
      }}
    />
  );
}

type RowProps = ViewProps &
  Pick<PressableProps, 'onPress' | 'disabled'> & { bottomDivider?: boolean };
export function ListRow({
  onPress,
  disabled,
  bottomDivider,
  style,
  accessibilityState,
  ...props
}: RowProps) {
  const { colors } = useAppTheme();
  const row = [
    styles.row,
    { borderColor: colors.divider },
    bottomDivider && { borderBottomWidth: StyleSheet.hairlineWidth },
    style,
  ];
  if (!onPress) return <View {...props} accessibilityState={accessibilityState} style={row} />;
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, ...accessibilityState }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [row, pressed && { backgroundColor: colors.subtle }]}
    />
  );
}
export function RowContent({ style, ...props }: ViewProps) {
  return <View {...props} style={[{ flex: 1, gap: 3 }, style]} />;
}
export function RowTitle({ style, ...props }: TextProps) {
  return <AppText {...props} style={[{ fontSize: 16, fontWeight: '600' }, style]} />;
}
export function RowSubtitle({ style, ...props }: TextProps) {
  const { colors } = useAppTheme();
  return <AppText {...props} style={[{ fontSize: 14, color: colors.muted }, style]} />;
}
export function Chevron({ color }: { color?: string }) {
  return <Icon name="chevron-right" color={color} />;
}

type AvatarProps = {
  size: number;
  source?: ImageSourcePropType;
  title?: string;
  style?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
};
export function Avatar({ size, source, title, style, titleStyle }: AvatarProps) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.subtle },
        style,
      ]}
    >
      {source ? (
        <Image source={source} style={{ width: size, height: size }} />
      ) : (
        <Text style={[{ fontSize: size * 0.4, fontWeight: '600', color: colors.text }, titleStyle]}>
          {title}
        </Text>
      )}
    </View>
  );
}

export function StatusBadge({
  title,
  color,
  variant,
}: {
  title: string;
  color: 'primary' | 'success';
  variant: 'outline' | 'solid';
}) {
  const { colors } = useAppTheme();
  const fill = variant === 'solid';
  return (
    <View
      style={[
        styles.badge,
        { borderColor: colors[color], backgroundColor: fill ? colors[color] : 'transparent' },
      ]}
    >
      <Text
        style={{ color: fill ? colors.surface : colors[color], fontWeight: '600', fontSize: 13 }}
      >
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { alignSelf: 'stretch', borderBottomWidth: 1, paddingVertical: 16 },
  heading: { fontWeight: '700', fontSize: 20, letterSpacing: -0.45 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  badge: {
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
});
