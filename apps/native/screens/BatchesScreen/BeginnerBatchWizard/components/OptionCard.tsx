import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface OptionCardProps {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  iconName?: string;
}

export function OptionCard({ title, subtitle, selected, onPress, iconName }: OptionCardProps) {
  const theme = useAppTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        styles.optionCard,
        {
          borderColor: selected ? theme.colors.primary : theme.colors.divider,

        },
      ]}
    >
      <View style={styles.optionRow}>
        {iconName ? (
          <View style={[styles.optionIcon, { backgroundColor: theme.colors.primary }]}>
            <Icon name={iconName} type="material" size={18} color={theme.colors.surface} />
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <AppText style={[styles.optionTitle, { color: theme.colors.text }]}>{title}</AppText>
          {subtitle ? (
            <AppText style={[styles.optionSubtitle, { color: theme.colors.muted }]}>{subtitle}</AppText>
          ) : null}
        </View>
        <Icon
          name={selected ? 'check-circle' : 'radio-button-unchecked'}
          type="material"
          size={22}
          color={selected ? theme.colors.primary : theme.colors.faint}
        />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  optionCard: { paddingVertical:14,borderBottomWidth:1 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  optionIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  optionTitle: { fontSize: 15, fontWeight: '700' },
  optionSubtitle: { fontSize: 13, marginTop: 2, lineHeight: 18 },
});
