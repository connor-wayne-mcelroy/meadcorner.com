import { MonthlyBars } from './MonthlyBars';
import { insightKeys } from '@/utils/insightQueries';
import { SectionStatus } from './SectionStatus';
import { Metric } from './Metric';
import { insightsApi } from '@/api/insights';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { StyleSheet, View } from 'react-native';

const TastingNoteRow = ({
  note,
}: {
  note: { date: string; batchName: string; rating: number; notes: string };
}) => {
  const theme = useAppTheme();
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const renderStars = (rating: number) => {
    return '⭐'.repeat(Math.round(rating));
  };

  return (
    <View style={[styles.noteRow, { borderColor: theme.colors.divider }]}>
      <View style={styles.noteHeader}>
        <AppText style={styles.batchName}>{note.batchName}</AppText>
        <AppText style={styles.noteDate}>{formatDate(note.date)}</AppText>
      </View>
      <View style={styles.ratingContainer}>
        <AppText style={styles.stars}>{renderStars(note.rating)}</AppText>
        <AppText style={styles.ratingText}>{note.rating}/5</AppText>
      </View>
      <AppText style={styles.noteText} numberOfLines={3}>
        {note.notes}
      </AppText>
    </View>
  );
};

export function TastingFeedbackSection() {
  const theme = useAppTheme();
  const query = useQuery({
    queryKey: insightKeys.tasting,
    queryFn: insightsApi.getTastingFeedback,
    meta: { silentErrors: true },
  });
  const tastingFeedback = query.data;

  const formatDecimal = (num: number, decimals: number = 1) => {
    return num.toFixed(decimals);
  };

  return (
    <View style={styles.section}>
      <AppText style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Tasting Feedback
      </AppText>

      <SectionStatus query={query} />

      {tastingFeedback && (
        <>
          {/* Average rating */}
          <View style={styles.ratingMetric}>
            <Metric value={`${formatDecimal(tastingFeedback.avgRating)}`} label="Average Rating" />
          </View>

          {/* Rating Trends Over Time Chart */}
          <MonthlyBars
            title="Average Rating by Month"
            max={5}
            decimals={1}
            series={tastingFeedback.ratingsOverTime.map(({ month, avgRating }) => ({
              month,
              value: avgRating,
            }))}
          />

          {/* Recent Tasting Notes */}
          {tastingFeedback.recentNotes && tastingFeedback.recentNotes.length > 0 && (
            <View style={styles.notesContainer}>
              <AppText style={[styles.notesTitle, { color: theme.colors.text }]}>
                Recent Tasting Notes
              </AppText>
              {tastingFeedback.recentNotes.slice(0, 3).map((note, index) => (
                <TastingNoteRow key={index} note={note} />
              ))}
            </View>
          )}

          {!tastingFeedback.recentNotes.length && !tastingFeedback.ratingsOverTime.length && (
            <View style={styles.emptyContainer}>
              <AppText style={[styles.emptyText, { color: theme.colors.muted }]}>
                No tasting notes yet
              </AppText>
              <AppText style={[styles.emptySubtext, { color: theme.colors.muted }]}>
                Add tasting notes to your batches to see them here
              </AppText>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 20,
  },
  ratingMetric: { flexDirection: 'row' },
  notesTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  notesContainer: {
    gap: 12,
  },
  noteRow: { paddingVertical: 14, borderBottomWidth: 1 },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  batchName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  noteDate: {
    fontSize: 12,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  stars: {
    fontSize: 16,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '500',
  },
  noteText: {
    fontSize: 14,
    lineHeight: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  emptyText: {
    fontSize: 16,
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
});
