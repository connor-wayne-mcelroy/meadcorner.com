import type {
  JournalItem,
} from '@/components/Journal/types';
import { formatDate } from '@/utils/date';
import { groupTimelineByDate } from '@/utils/timelineUtils';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { usePublicTimelineData } from '../usePublicTimelineData';
import { PublicJournalEntry } from './PublicJournalEntry';

export function PublicJournalTimeline() {
  const theme = useAppTheme();
  const { timelineData } = usePublicTimelineData();

  // Group entries by date
  const groupedData = groupTimelineByDate(timelineData);

  // Sort groups by date (newest first)
  groupedData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Sort entries within each group by time (newest first)
  groupedData.forEach(group => {
    group.entries.sort((a, b) => {
      return new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime();
    });
  });

  // Flatten for FlatList with date headers
  const flatData: (JournalItem | { type: 'date-header'; date: string })[] = [];
  groupedData.forEach(group => {
    flatData.push({ type: 'date-header', date: group.date });
    flatData.push(...group.entries);
  });

  if (timelineData.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: theme.colors.surface }]}>
        <AppText style={[styles.emptyText, { color: theme.colors.muted }]}>
          No journal entries yet
        </AppText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={flatData}
        renderItem={({ item, index }) => {
          if (item.type === 'date-header') {
            return (
              <View style={[styles.dateHeader, {
                backgroundColor: theme.colors.background,
                borderBottomColor: theme.colors.divider
              }]}>
                <AppText style={[styles.dateText, { color: theme.colors.text }]}>{formatDate(item.date)}</AppText>
              </View>
            );
          } else {
            const groupIndex = flatData.findIndex((entry, i) =>
              i < index && entry.type === 'date-header'
            );
            const currentGroup = groupedData[groupIndex];
            const entryIndex = currentGroup.entries.findIndex(entry => entry.id === item.id);
            const isLastInGroup = entryIndex === currentGroup.entries.length - 1;
            const isLastGroup = groupIndex === groupedData.length - 1;
            const isLast = isLastInGroup && isLastGroup;

            return (
              <PublicJournalEntry
                item={item}
                isLast={isLast}
              />
            );
          }
        }}
        keyExtractor={(item, index) =>
          item.type === 'date-header'
            ? `date-${item.date}`
            : `${item.type}-${item.id}`
        }
        showsVerticalScrollIndicator={false}
        scrollEnabled={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
  },
  dateHeader: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  dateText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

