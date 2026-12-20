import { formatDate } from '@/utils/date';
import { groupTimelineByDate } from '@/utils/timelineUtils';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import type { JournalItem } from '@/components/Journal/types';
import { ActionButton } from '@/components/ui/Actions';
import { JournalEntry } from '@/components/Journal/Entry';
import { UpdateBottlingModal } from './UpdateBottlingModal';
import { UpdateIngredientModal } from './UpdateIngredientModal';
import { UpdateNoteModal } from './UpdateNoteModal';
import { UpdatePhotoModal } from './UpdatePhotoModal';
import { UpdatePhReadingModal } from './UpdatePhReadingModal';
import { UpdateReadingModal } from './UpdateReadingModal';
import { UpdateStepFeedModal } from './UpdateStepFeedModal';
import { UpdateTastingNoteModal } from './UpdateTastingNoteModal';
import { UpdateTemperatureReadingModal } from './UpdateTemperatureReadingModal';
import { useTimelineData } from './useTimelineData';

export function JournalTimeline({
  batchId,
  header,
}: {
  batchId: number;
  header?: React.ReactElement;
}) {
  const theme = useAppTheme();
  const { timelineData, loading, incomplete, retry } = useTimelineData(batchId);
  const [editing, setEditing] = useState<JournalItem | null>(null);
  const close = () => setEditing(null);
  // Group entries by date
  const groupedData = groupTimelineByDate(timelineData);

  // Create flat data array with date headers and entries
  const flatData: (JournalItem | { type: 'date-header'; date: string })[] = groupedData.flatMap(
    (group) => [{ type: 'date-header', date: group.date }, ...group.entries]
  );

  return (
    <>
      <FlatList
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 84 }}
        ListHeaderComponent={
          <>
            {header}
            {incomplete && (
              <View style={styles.message}>
                <AppText variant="body">Some journal entries couldn’t load.</AppText>
                <ActionButton variant="clear" title="Try again" onPress={retry} />
              </View>
            )}
          </>
        }
        ListEmptyComponent={
          incomplete ? null : (
            <View style={styles.message}>
              <AppText variant="title">
                {loading ? 'Loading journal…' : 'No journal entries yet'}
              </AppText>
              {!loading && (
                <AppText variant="caption">
                  Tap + to log a reading, add a photo or write your first note.
                </AppText>
              )}
            </View>
          )
        }
        data={flatData}
        renderItem={({ item, index }) => {
          if (item.type === 'date-header') {
            return (
              <View
                style={[
                  styles.dateHeader,
                  {
                    backgroundColor: theme.colors.background,
                    borderBottomColor: theme.colors.divider,
                  },
                ]}
              >
                <AppText style={[styles.dateText, { color: theme.colors.muted }]}>
                  {formatDate(item.date)}
                </AppText>
              </View>
            );
          } else {
            // The last entry of the last group is the last row. (Matching
            // by id doesn't work: ids repeat across entry types.)
            const isLast = index === flatData.length - 1;

            return <JournalEntry item={item} isLast={isLast} onEdit={setEditing} />;
          }
        }}
        keyExtractor={(item) =>
          item.type === 'date-header' ? `date-${item.date}` : `${item.type}-${item.id}`
        }
        showsVerticalScrollIndicator={false}
      />
      {editing?.type === 'bottling' && <UpdateBottlingModal bottling={editing} onClose={close} />}

      {editing?.type === 'nutrient' && (
        <UpdateIngredientModal ingredientAddition={editing} onClose={close} />
      )}
      {editing?.type === 'tasting' && (
        <UpdateTastingNoteModal tastingNote={editing} onClose={close} />
      )}
      {editing?.type === 'note' && <UpdateNoteModal note={editing} onClose={close} />}
      {editing?.type === 'reading' && <UpdateReadingModal reading={editing} onClose={close} />}
      {editing?.type === 'ph-reading' && (
        <UpdatePhReadingModal phReading={editing} onClose={close} />
      )}
      {editing?.type === 'temperature-reading' && (
        <UpdateTemperatureReadingModal reading={editing} onClose={close} />
      )}
      {editing?.type === 'photo' && <UpdatePhotoModal photo={editing} onClose={close} />}
      {editing?.type === 'step-feed' && <UpdateStepFeedModal stepFeed={editing} onClose={close} />}
    </>
  );
}

const styles = StyleSheet.create({
  dateHeader: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  dateText: {
    fontSize: 14,
    fontWeight: '600',
  },
  message: { padding: 20, gap: 6, alignItems: 'flex-start' },
});
