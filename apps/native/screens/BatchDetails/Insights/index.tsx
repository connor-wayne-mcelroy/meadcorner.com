import { daysBetween } from '@/utils/date';
import { getFermentationStats, type FermentationStats } from '@/api/fermentationStats';
import { useBatch } from '@/hooks/useBatch';
import { useBatchId } from '@/screens/BatchDetails/hooks/useBatchId';
import { useTemperatureReadings } from '@/screens/BatchDetails/hooks/useTemperatureReadings';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';
import { TrendChart } from './TrendChart';
import {
  describeFermentationStatus,
  formatFermentationStatusLabel,
} from '@/utils/fermentationStatus';
import { daysToFinalGravity, summarizeReadings } from '@meadcorner/brewing/readingSummary';
import { formatVolumeDisplay } from '@/utils/volumeUtils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { Icon } from '@/components/ui/Icon';
import { Section, SectionTitle } from '@/components/ui/Surfaces';
import { useFocusEffect } from 'expo-router';
import React, { useCallback } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { InsightRow } from './InsightRow';
import { Metric } from '@/screens/Insights/Metric';
import { TemperatureChart } from './TemperatureChart';
import { BatchHydrometerCard } from './hydrometer/BatchHydrometerCard';
import { useBatchHydrometerReadings } from '@/hooks/hydrometers/useHydrometers';

export function BatchInsights() {
  const theme = useAppTheme();
  const batchId = useBatchId();
  const { data: batch, isLoading: isLoadingBatch } = useBatch(batchId);
  const {
    data: temperatureReadings = [],
    isLoading: loadingTemperatures,
    isError: temperatureError,
  } = useTemperatureReadings(batchId);
  // Once a batch has hydrometer data, the Hydrometer card's chart also shows
  // the Journal's gravity and temperature readings, so the two older charts
  // step aside. Until that data loads (or if it fails), they stay.
  const { data: hydrometerReadings } = useBatchHydrometerReadings(batchId);
  const chartsConsolidated = (hydrometerReadings?.attachments.length ?? 0) > 0;
  const { data: units = [] } = useUnits();
  const queryClient = useQueryClient();
  const { data: fermentationStats, isLoading: isLoadingStats } = useQuery({
    queryKey: ['fermentationStats', batchId],
    // The completion flag and date live on the batch, cached without a
    // staleTime: refresh it with the stats, and hand both over together, so a
    // status that turns Complete arrives with the date it was completed.
    // A batch fetch already in flight is reused, not restarted.
    queryFn: async () => {
      const stats = await getFermentationStats(batchId);
      await queryClient.refetchQueries(
        { queryKey: ['batches', batchId], exact: true, type: 'active' },
        { cancelRefetch: false }
      );
      return stats;
    },
    enabled: !!batchId,
    // Readings logged on another device change these, and the app-wide
    // staleTime is Infinity: bound it so opening Insights again picks them up.
    staleTime: 60_000,
    // Refreshed on screen focus: a failed refresh keeps the cached stats
    // rather than raising an alert.
    meta: { silentRefreshErrors: true },
  });
  // React Query's refetch-on-focus isn't wired to screen focus on native, and
  // switching tabs leaves this query mounted. Only a stale one is refetched,
  // and one already loading is left to finish.
  useFocusEffect(
    useCallback(() => {
      queryClient.refetchQueries(
        { queryKey: ['fermentationStats', batchId], stale: true, type: 'active' },
        { cancelRefetch: false }
      );
    }, [queryClient, batchId])
  );

  if (isLoadingBatch || isLoadingStats) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <AppText style={[styles.loadingText, { color: theme.colors.muted }]}>
          Loading insights…
        </AppText>
      </View>
    );
  }

  if (!batch || !fermentationStats) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <Icon
          name="alert-circle-outline"
          type="material-community"
          size={48}
          color={theme.colors.error}
        />
        <AppText style={[styles.errorText, { color: theme.colors.error }]}>
          Could not load batch data.
        </AppText>
      </View>
    );
  }

  // An OTA can reach a device before the API deploy that serves these fields.
  // The types say they are always present; at runtime, for that window, they
  // are not — and treating an absent hasEnoughData as false would show "Not
  // Enough Data" for every batch. Distinguished by === undefined rather than
  // ??, because the new API returns null for values it deliberately withholds
  // and those must not fall back to the local math this branch replaced.
  const stats: Partial<FermentationStats> = fermentationStats;
  const isLegacyStats = stats.gravitySeries === undefined;

  // Readings and step feed pre/post gravities, merged chronologically by the
  // API — a batch measured only via step feeds still has data to show.
  const gravitySeries = stats.gravitySeries ?? stats.readings ?? [];
  const hasEnoughData = stats.hasEnoughData ?? gravitySeries.length >= 2;

  // Fermentation status from the API: fermenting, slowing, stalled, stable,
  // complete. Absent while an OTA runs against an API that predates it, when
  // the old two-way status stands in.
  const statusDisplay = describeFermentationStatus(stats.status, batch.fermentationCompleted);

  if (!hasEnoughData) {
    // The hydrometer card renders above this state so a batch measured only
    // by a hydrometer still shows its device data.
    return (
      <ScrollView
        style={[styles.container, { backgroundColor: theme.colors.background }]}
        contentContainerStyle={styles.notEnoughDataContent}
      >
        <BatchHydrometerCard
          batch={batch}
          manualReadings={gravitySeries}
          manualTemperatures={temperatureReadings}
        />
        <View style={[styles.center, styles.notEnoughData]}>
          {/* Short of readings, the only status there can be is the user's own
              call that fermentation is done — the batch list shows it too. */}
          {statusDisplay?.label === 'Complete' && (
            <View style={styles.completeNotice}>
              <Icon name="check-circle" type="material" size={20} color={theme.colors.success} />
              <AppText style={[styles.completeNoticeText, { color: theme.colors.text }]}>
                Fermentation complete
              </AppText>
            </View>
          )}
          <AppText variant="title">Start with two readings</AppText>
          <AppText variant="caption" style={{ marginTop: 8, textAlign: 'center' }}>
            Log two gravity readings in the journal to see batch statistics. Readings before and
            after a step feed count.
            {chartsConsolidated ? ' Automatic hydrometer readings are shown separately.' : ''}
          </AppText>
        </View>
      </ScrollView>
    );
  }

  // The batch is refreshed with the status, but a failed batch refresh keeps
  // the cached flag: completion comes from the status when there is one.
  const isCompleted = stats.status
    ? stats.status.state === 'complete'
    : batch.fermentationCompleted;
  const legacy = isLegacyStats ? summarizeReadings(gravitySeries) : null;
  const daysToFG = daysToFinalGravity(
    gravitySeries,
    batch.startDate,
    isCompleted ? batch.fermentationCompletedAt : null
  );

  const daysSinceStart = daysBetween(batch.startDate);

  // Get the batch's preferred volume unit
  const volumeUnit = batch.preferredVolumeUnitId
    ? units.find((unit) => unit.id === batch.preferredVolumeUnitId)
    : units.find((unit) => unit.key === 'gallons');

  // Format volume using batch's preferred unit
  const formattedVolume = formatVolumeDisplay(batch.gallons, volumeUnit);

  const fermentationStatus = statusDisplay
    ? formatFermentationStatusLabel(statusDisplay)
    : isCompleted
      ? 'Fermentation Complete'
      : 'Fermenting';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      {/* Hydrometer (beta; renders only for users with a hydrometer) */}
      <BatchHydrometerCard
        batch={batch}
        manualReadings={gravitySeries}
        manualTemperatures={temperatureReadings}
      />

      {/* Key Metrics */}
      <View>
        <View style={styles.metricsGrid}>
          {/* ABV is never recomputed locally: the API returns null precisely
              when there is no measured OG to anchor one to, and the local
              og-to-fg math would read a pre-feeding SG as the start. */}
          <Metric
            label="ABV"
            value={stats.abv != null ? `${stats.abv.toFixed(1)}%` : '--'}
            subtitle={
              (stats.stepFeedCount ?? 0) > 0 && stats.effectiveOG != null
                ? `Adj. OG ${stats.effectiveOG.toFixed(3)}`
                : undefined
            }
          />
          <Metric label="Age" value={`${daysSinceStart}d`} />
          <Metric label="Volume" value={formattedVolume} />
        </View>
        <AppText variant="caption" style={{ marginTop: 10 }}>
          {batch.publicViewCount ?? 0} views · {batch.publicImportCount ?? 0} imports
        </AppText>
      </View>

      <Section>
        <SectionTitle style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Fermentation
        </SectionTitle>
        {/* The API withholds OG when the series opens on a step feed: a
            pre-feeding SG is a mid-fermentation value, not a starting gravity. */}
        <InsightRow
          label="Starting gravity"
          value={(isLegacyStats ? legacy?.og : stats.og)?.toFixed(3) ?? '--'}
          icon="arrow-up-bold-box-outline"
        />
        <InsightRow
          label="Final gravity"
          value={(isLegacyStats ? legacy?.fg : stats.fg)?.toFixed(3) ?? '--'}
          icon="arrow-down-bold-box-outline"
        />
        {/* Both come from the API, which measures a step-fed batch against its
            effective OG — the local og-to-fg math ignores the sugar added
            mid-ferment and reads a post-feeding SG as going backwards. */}
        <InsightRow
          label="Fermentation rate"
          value={
            (isLegacyStats ? legacy?.fermentationRate : stats.fermentationRate)?.toFixed(2) ?? null
          }
          icon="chart-timeline-variant"
          unit=" SG pts/day"
        />
        <InsightRow
          label="Attenuation"
          value={(isLegacyStats ? legacy?.attenuation : stats.attenuation)?.toFixed(1) ?? null}
          icon="chart-donut"
          unit="%"
        />
        <InsightRow
          label="Days to final gravity"
          value={daysToFG}
          icon="calendar-check"
          unit=" days"
        />
        <InsightRow label="Status" value={fermentationStatus} icon="check-circle-outline" />
        {statusDisplay && (
          <AppText style={[styles.statusExplanation, { color: theme.colors.muted }]}>
            {statusDisplay.explanation}
            {statusDisplay.staleness && ` ${statusDisplay.staleness}`}
          </AppText>
        )}
        {isCompleted && batch.fermentationCompletedAt && (
          <InsightRow
            label="Completed on"
            value={new Date(batch.fermentationCompletedAt).toLocaleDateString()}
            icon="calendar-check"
          />
        )}
      </Section>

      {!chartsConsolidated && (
        <>
          <Section>
            <SectionTitle style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Specific gravity
            </SectionTitle>
            <TrendChart
              points={gravitySeries.map((p) => ({ t: Date.parse(p.date), v: p.specificGravity }))}
              precision={3}
              color={theme.colors.primary}
            />
          </Section>

          <Section>
            <SectionTitle style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Temperature
            </SectionTitle>
            {loadingTemperatures ? (
              <ActivityIndicator />
            ) : temperatureError && !temperatureReadings.length ? (
              <AppText variant="caption">Temperature readings couldn’t load.</AppText>
            ) : (
              <TemperatureChart readings={temperatureReadings} />
            )}
          </Section>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  notEnoughDataContent: {
    padding: 16,
    flexGrow: 1,
  },
  notEnoughData: {
    flexGrow: 1,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  metricsGrid: { flexDirection: 'row', gap: 12 },
  sectionTitle: {
    marginBottom: 8,
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'left',
  },
  completeNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
  },
  completeNoticeText: {
    fontSize: 16,
    fontWeight: '600',
  },
  statusExplanation: {
    fontSize: 14,
    lineHeight: 20,
    paddingVertical: 8,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  errorText: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
