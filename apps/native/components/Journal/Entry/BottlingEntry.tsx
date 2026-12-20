import { Icons } from '@/components/Icons';
import { useCarbonationTypes } from '@/components/Journal/useCarbonationTypes';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import type { BottlingItem } from '@/components/Journal/types';

interface BottlingEntryProps {
  item: BottlingItem;
  isLast?: boolean;
  onPress: () => void;
}

export function BottlingEntry({ item, isLast = false, onPress }: BottlingEntryProps) {
  const theme = useAppTheme();
  const { data: carbonationTypes } = useCarbonationTypes();

  // Handle both old string format and new ID format
  const getCarbonationName = () => {
    if (carbonationTypes && item.carbonationTypeId) {
      const carbonationType = carbonationTypes.find(ct => ct.id === item.carbonationTypeId);
      return carbonationType?.name || 'Unknown';
    }

    return 'Unknown';
  };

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
          name={Icons.bottle}
          type="material"
          color={theme.colors.primary}
          size={20}
          style={styles.icon}
        />
        <View style={styles.details}>
          <AppText style={[styles.title, { color: theme.colors.text }]}>
            {item.bottleCount} x {item.bottleSize}{item.unitAbbreviation || 'units'}
          </AppText>
          <View style={[styles.carbonationBadge, { backgroundColor: theme.colors.success }]}>
            <Icon name={Icons.carbonation} type="material" size={12} color={theme.colors.surface} />
            <AppText style={[styles.carbonationText, { color: theme.colors.surface }]}>
              {getCarbonationName()}
            </AppText>
          </View>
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
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  carbonationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  carbonationText: {
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 4,
  },
  notes: {
    fontSize: 14,
    lineHeight: 20,
  },
});

