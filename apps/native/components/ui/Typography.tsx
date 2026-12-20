import React from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';
import { useAppTheme } from '@/theme';

const typography = StyleSheet.create({
  heading: { fontSize: 24, fontWeight: '700', letterSpacing: -0.7 },
  title: { fontSize: 19, fontWeight: '700', letterSpacing: -0.35 },
  body: { fontSize: 16, lineHeight: 23 },
  caption: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 14, fontWeight: '600' },
  metric: { fontSize: 26, fontWeight: '700', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
});

export function AppText({
  variant,
  style,
  ...props
}: TextProps & { variant?: keyof typeof typography }) {
  const { colors } = useAppTheme();
  return (
    <Text
      accessibilityRole={variant === 'heading' || variant === 'title' ? 'header' : undefined}
      {...props}
      style={[
        { color: variant === 'caption' ? colors.muted : colors.text },
        variant && typography[variant],
        style,
      ]}
    />
  );
}
