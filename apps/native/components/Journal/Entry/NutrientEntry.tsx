import { getCategoryIcon } from '@/utils/categoryIcons';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import type { NutrientItem } from '@/components/Journal/types';

interface NutrientEntryProps {
  item: NutrientItem;
  isLast?: boolean;
  onPress: () => void;
}

export function NutrientEntry({ item, isLast = false, onPress }: NutrientEntryProps) {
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
          name={getCategoryIcon(item.categoryName)}
          type="material"
          color={theme.colors.primary}
          size={20}
          style={styles.icon}
        />
        <View style={styles.details}>
          <AppText style={[styles.title, { color: theme.colors.text }]}>{item.ingredientName}</AppText>
          <AppText style={[styles.amount, { color: theme.colors.muted }]}>
            {item.amount} {item.unitName}
          </AppText>
          {item.note && (
            <AppText style={[styles.note, { color: theme.colors.muted }]}>{item.note}</AppText>
          )}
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
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  amount: {
    fontSize: 14,
    marginBottom: 2,
  },
  note: {
    fontSize: 13,
    fontStyle: 'italic',
  },
});

