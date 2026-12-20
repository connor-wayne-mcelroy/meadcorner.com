import { MonthlyBars } from './MonthlyBars';
import { insightKeys } from '@/utils/insightQueries';
import { SectionStatus } from './SectionStatus';
import { Metric } from './Metric';
import { insightsApi } from '@/api/insights';
import { Icons } from '@/components/Icons';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { Icon } from '@/components/ui/Icon';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { StyleSheet, View } from 'react-native';

const BatchPhotoRow = ({ batch }: { batch: { name: string; count: number } }) => {
  const theme = useAppTheme();

  return (
    <View style={[styles.batchRow, { borderColor: theme.colors.divider }]}>
      <View style={styles.batchHeader}>
        <AppText style={styles.batchName}>{batch.name}</AppText>
        <View style={styles.photoCount}>
          <Icon
            name={Icons.photos}
            size={16}
            color={theme.colors.primary}
            type="material-community"
          />
          <AppText style={styles.photoNumber}>{batch.count}</AppText>
        </View>
      </View>
    </View>
  );
};

export function PhotoActivitySection() {
  const theme = useAppTheme();
  const query = useQuery({
    queryKey: insightKeys.photos,
    queryFn: insightsApi.getPhotoActivity,
    meta: { silentErrors: true },
  });
  const photoActivity = query.data;

  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  return (
    <View style={styles.section}>
      <AppText style={[styles.sectionTitle, { color: theme.colors.text }]}>Photo Activity</AppText>

      <SectionStatus query={query} />

      {photoActivity && (
        <>
          {/* Total photos */}
          <View style={styles.totalPhotos}>
            <Metric value={formatNumber(photoActivity.totalPhotos)} label="Total Photos" />
          </View>

          {/* Photo Uploads Chart */}
          <MonthlyBars
            title="Photo Uploads by Month"
            series={photoActivity.uploadsOverTime.map(({ month, count }) => ({
              month,
              value: count,
            }))}
          />

          {/* Top Batches by Photos */}
          {photoActivity.topBatchesByPhotos && photoActivity.topBatchesByPhotos.length > 0 && (
            <View style={styles.batchesContainer}>
              <AppText style={[styles.batchesTitle, { color: theme.colors.text }]}>
                Batches with Most Photos
              </AppText>
              {photoActivity.topBatchesByPhotos.slice(0, 5).map((batch, index) => (
                <BatchPhotoRow key={index} batch={batch} />
              ))}
            </View>
          )}

          {photoActivity.totalPhotos === 0 && (
            <View style={styles.emptyContainer}>
              <AppText style={[styles.emptyText, { color: theme.colors.muted }]}>
                No photos yet
              </AppText>
              <AppText style={[styles.emptySubtext, { color: theme.colors.muted }]}>
                Add photos to your batches to see them here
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
  totalPhotos: { flexDirection: 'row' },
  batchesContainer: {
    marginTop: 24,
  },
  batchesTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  batchRow: { paddingVertical: 14, borderBottomWidth: 1 },
  batchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  batchName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  photoCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  photoNumber: {
    fontSize: 14,
    fontWeight: '600',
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
