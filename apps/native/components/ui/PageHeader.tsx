import Feather from '@expo/vector-icons/Feather';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/theme';

export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  const navigation = useNavigation();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[styles.header, { paddingTop: insets.top + 16, backgroundColor: colors.background }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open menu"
        hitSlop={10}
        onPress={() => navigation.dispatch(DrawerActions.toggleDrawer())}
      >
        <Feather name="menu" size={25} color={colors.text} />
      </Pressable>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export function AddButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.add,
        { backgroundColor: colors.primary, opacity: pressed ? 0.75 : 1 },
      ]}
    >
      <Feather name="plus" size={25} color={colors.onPrimary} />
    </Pressable>
  );
}
const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  title: { flex: 1, fontSize: 34, letterSpacing: -1.25, fontWeight: '700' },
  add: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
