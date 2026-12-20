import { Icons } from '@/components/Icons';
import { RatingStars } from '@/components/Journal/RatingStars';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import type { TastingItem } from '@/components/Journal/types';

interface TastingEntryProps {
  item: TastingItem;
  isLast?: boolean;
  onPress: () => void;
}

export function TastingEntry({ item, isLast = false, onPress }: TastingEntryProps) {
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
          name={Icons.star}
          type="material"
          color={theme.colors.primary}
          size={20}
          style={styles.icon}
        />
        <View style={styles.details}>
          <View style={styles.header}>
            <RatingStars rating={item.rating} />
          </View>
          {item.notes && <AppText style={[styles.notes, { color: theme.colors.text }]}>{item.notes}</AppText>}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 4,
  },
  notes: {
    fontSize: 16,
    lineHeight: 22,
  },
});

