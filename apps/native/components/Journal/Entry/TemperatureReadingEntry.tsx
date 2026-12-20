import { Icons } from '@/components/Icons';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import type { TemperatureReadingItem } from '@/components/Journal/types';

interface TemperatureReadingEntryProps {
  item: TemperatureReadingItem;
  isLast?: boolean;
  onPress: () => void;
}

export function TemperatureReadingEntry({ item, isLast = false, onPress }: TemperatureReadingEntryProps) {
  const theme = useAppTheme();

  return (
    <TouchableOpacity
      style={[
        styles.container,
        !isLast && [styles.borderBottom, { borderBottomColor: theme.colors.divider }]
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <Icon
          name={Icons.temperature}
          type="material-community"
          color={theme.colors.primary}
          size={20}
          style={styles.icon}
        />
        <View style={styles.details}>
          <AppText style={[styles.value, { color: theme.colors.text }]}>
            {Number(item.temperature).toFixed(1)}{'\u00b0'}{item.unit}
          </AppText>
          {item.notes && <AppText style={[styles.notes, { color: theme.colors.muted }]}>{item.notes}</AppText>}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  borderBottom: {
    borderBottomWidth: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  icon: {
    marginRight: 12,
    marginTop: 2,
  },
  details: {
    flex: 1,
  },
  value: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 2,
  },
  notes: {
    fontSize: 14,
    lineHeight: 20,
  },
});
