import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { Pressable, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useAppTheme } from '@/theme';

export type IconProps = {
  name: string;
  type?: 'material' | 'material-community' | 'ionicon';
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

function Glyph({ name, type, color, size = 24, style }: IconProps) {
  const Font =
    type === 'material-community'
      ? MaterialCommunityIcons
      : type === 'ionicon'
        ? Ionicons
        : MaterialIcons;
  const glyph = Object.prototype.hasOwnProperty.call(Font.glyphMap, name) ? name : 'help';
  return (
    <Font name={glyph as keyof typeof Font.glyphMap} size={size} color={color} style={style} />
  );
}

export function Icon({
  onPress,
  disabled,
  accessibilityLabel,
  containerStyle,
  ...props
}: IconProps) {
  const { colors } = useAppTheme();
  const icon = <Glyph color={colors.text} {...props} />;
  if (onPress)
    return (
      <Pressable
        onPress={onPress}
        disabled={disabled}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? props.name.replaceAll('-', ' ')}
        style={({ pressed }) => [containerStyle, { opacity: disabled || pressed ? 0.5 : 1 }]}
      >
        {icon}
      </Pressable>
    );
  return (
    <View
      style={containerStyle}
      accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
    >
      {icon}
    </View>
  );
}

export type Adornment = IconProps | React.ReactElement;
export function adornment(value?: Adornment) {
  if (!value || React.isValidElement(value)) return value;
  return <Icon {...value} />;
}
