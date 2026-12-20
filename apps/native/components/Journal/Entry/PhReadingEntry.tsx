import { Icons } from '@/components/Icons';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import type { PhReadingItem } from '@/components/Journal/types';

interface PhReadingEntryProps {
  item: PhReadingItem;
  isLast?: boolean;
  onPress: () => void;
}

export function PhReadingEntry({ item, isLast = false, onPress }: PhReadingEntryProps) {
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
          name={Icons.science}
          type="material-community"
          color={theme.colors.primary}
          size={20}
          style={styles.icon}
        />
        <View style={styles.details}>
          <AppText style={[styles.phValue, { color: theme.colors.text }]}>
            pH {Number(item.phValue).toFixed(1)}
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
  phValue: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 2,
  },
  notes: {
    fontSize: 14,
    lineHeight: 20,
  },
});

