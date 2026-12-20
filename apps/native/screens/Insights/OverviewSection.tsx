import { insightKeys } from '@/utils/insightQueries';
import { SectionStatus } from './SectionStatus';
import { Metric } from './Metric';
import { insightsApi } from '@/api/insights';
import { useMe } from '@/hooks/useMe';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';
import { formatVolumeDisplay } from '@/utils/volumeUtils';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export function OverviewSection() {
  const theme = useAppTheme();
  const query = useQuery({
    queryKey: insightKeys.overview,
    queryFn: insightsApi.getOverview,
    meta: { silentErrors: true },
  });
  const overview = query.data;

  const { data: user } = useMe();
  const { data: units = [] } = useUnits();

  // Get user's preferred volume unit
  const preferredUnit = user?.preferredVolumeUnitId
    ? units.find((unit) => unit.id === user.preferredVolumeUnitId)
    : units.find((unit) => unit.key === 'gallons');

  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  const formatDecimal = (num: number, decimals: number = 1) => {
    return num.toFixed(decimals);
  };

  return (
    <View style={styles.overviewSection}>
      <AppText style={[styles.sectionTitle, { color: theme.colors.text }]}>Overview</AppText>

      <SectionStatus query={query} />

      {overview && (
        <View style={styles.statsContainer}>
          <View style={styles.pair}>
            <Metric value={formatNumber(overview.totalBatches)} label="Total Batches" />
            <Metric
              value={
                overview.totalGallonsBrewed
                  ? formatVolumeDisplay(overview.totalGallonsBrewed, preferredUnit)
                  : '0.0'
              }
              label="Total Volume"
            />
          </View>

          <View style={styles.pair}>
            <Metric
              value={formatNumber(overview.activeFermentations)}
              label="Active Fermentations"
            />
            <Metric
              value={formatNumber(overview.completedFermentations)}
              label="Completed Fermentations"
            />
          </View>

          <View style={styles.pair}>
            <Metric
              value={
                overview.avgBatchSize
                  ? formatVolumeDisplay(overview.avgBatchSize, preferredUnit)
                  : '0.0'
              }
              label="Avg Batch Size"
            />
            <Metric value={formatNumber(overview.totalBottles)} label="Total Bottles" />
          </View>

          <View style={styles.pair}>
            <Metric value={`${formatDecimal(overview.avgRating, 1)}`} label="Avg Rating" />
            <Metric
              value={`${formatDecimal(overview.percentPublicBatches || 0)}%`}
              label="Public Batches"
            />
          </View>

          {/* Public Engagement Stats - Own Row */}
          <View style={styles.pair}>
            <Metric value={formatNumber(overview.totalPublicViews || 0)} label="Public Views" />
            <Metric value={formatNumber(overview.totalPublicImports || 0)} label="Public Imports" />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overviewSection: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 6,
  },
  statsContainer: { gap: 0 },
  pair: {
    flexDirection: 'row',
    gap: 12,
  },
});
