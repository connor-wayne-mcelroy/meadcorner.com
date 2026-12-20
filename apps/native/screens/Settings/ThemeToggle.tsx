import { PreferenceSwitch } from '@/components/ui/Actions';
import { Icon } from '@/components/ui/Icon';
import { Section } from '@/components/ui/Surfaces';
import { AppText } from '@/components/ui/Typography';
import { useThemeContext } from '@/contexts/ThemeContext';
import { useAppTheme } from '@/theme';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export function ThemeToggle() {
  const { colors, mode } = useAppTheme();
  const { toggleTheme } = useThemeContext();
  return (
    <Section style={styles.row}>
      <Icon name={mode === 'dark' ? 'dark-mode' : 'light-mode'} color={colors.primary} />
      <View style={styles.copy}>
        <AppText variant="title">Dark mode</AppText>
      </View>
      <PreferenceSwitch
        accessibilityLabel="Dark mode"
        value={mode === 'dark'}
        onValueChange={toggleTheme}
      />
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, margin: 0 },
  copy: { flex: 1, gap: 4 },
});
