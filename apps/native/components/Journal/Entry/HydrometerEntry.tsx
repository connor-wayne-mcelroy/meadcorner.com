import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { HydrometerItem } from '@/components/Journal/types';
import { formatDate } from '@/utils/date';
import { describeHydrometerEntry } from '@/utils/hydrometerJournal';

interface HydrometerEntryProps {
  item: HydrometerItem;
  isLast?: boolean;
}

// Not pressable: attachments are managed from the Insights tab.
export function HydrometerEntry({ item, isLast = false }: HydrometerEntryProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        !isLast && [styles.borderBottom, { borderBottomColor: theme.colors.divider }],
      ]}
    >
      <View style={styles.content}>
        <Icon
          name="sensors"
          type="material"
          color={theme.colors.primary}
          size={20}
          style={styles.icon}
        />
        <View style={styles.details}>
          <AppText style={[styles.value, { color: theme.colors.text }]}>
            {describeHydrometerEntry(item, (date) => formatDate(date))}
          </AppText>
        </View>
      </View>
    </View>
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
    fontSize: 16,
    fontWeight: '600',
  },
});
