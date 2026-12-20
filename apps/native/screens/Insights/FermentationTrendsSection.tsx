import { insightKeys } from '@/utils/insightQueries';
import { SectionStatus } from './SectionStatus';
import { Metric } from './Metric';
import { FermentationTrend, insightsApi } from '@/api/insights';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { useQuery } from '@tanstack/react-query';
import React, { useState } from 'react';
import { ScrollView, Modal, StyleSheet, TouchableOpacity, View } from 'react-native';
import { TrendChart } from '@/screens/BatchDetails/Insights/TrendChart';
import { fermentationSummary } from './summary';

const BatchSelector = ({
  batches,
  selectedBatchId,
  onSelectBatch,
}: {
  batches: FermentationTrend[];
  selectedBatchId: number;
  onSelectBatch: (batchId: number) => void;
}) => {
  const theme = useAppTheme();
  const [isOpen, setIsOpen] = useState(false);
  const selectedBatch = batches.find((b) => b.batchId === selectedBatchId);

  return (
    <View style={styles.batchSelector}>
      <TouchableOpacity
        style={[
          styles.dropdownButton,
          {
            borderColor: theme.colors.divider,
            backgroundColor: theme.colors.background,
          },
        ]}
        onPress={() => setIsOpen(true)}
      >
        <AppText style={[styles.dropdownButtonText, { color: theme.colors.text }]}>
          {selectedBatch?.name || 'Select a batch'}
        </AppText>
        <AppText style={[styles.dropdownArrow, { color: theme.colors.muted }]}>▼</AppText>
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
        >
          <View
            style={[
              styles.dropdownMenu,
              {
                backgroundColor: theme.colors.background,
                shadowColor: theme.colors.text,
              },
            ]}
          >
            <ScrollView>
              {batches.map((batch) => (
                <TouchableOpacity
                  key={batch.batchId}
                  style={[
                    styles.dropdownItem,
                    { backgroundColor: theme.colors.surface },
                    selectedBatchId === batch.batchId && {
                      backgroundColor: theme.colors.subtle,
                    },
                  ]}
                  onPress={() => {
                    onSelectBatch(batch.batchId);
                    setIsOpen(false);
                  }}
                >
                  <AppText
                    style={[
                      styles.dropdownItemText,
                      { color: theme.colors.text },
                      selectedBatchId === batch.batchId && {
                        color: theme.colors.text,
                        fontWeight: '600',
                      },
                    ]}
                  >
                    {batch.name}
                  </AppText>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

function GravityHistory({ trends }: { trends: FermentationTrend[] }) {
  const [selectedId, select] = useState<number>();
  const { colors } = useAppTheme();
  const eligible = trends.filter((t) => t.sgReadings.length > 1 && t.finalSG != null);
  const batch = eligible.find((t) => t.batchId === selectedId) ?? eligible[0];
  if (!batch)
    return (
      <AppText variant="caption">
        Complete a batch with at least two gravity readings to see its trend.
      </AppText>
    );
  return (
    <View style={styles.chartContainer}>
      <AppText style={styles.chartTitle}>Specific gravity</AppText>
      <BatchSelector batches={eligible} selectedBatchId={batch.batchId} onSelectBatch={select} />
      <TrendChart
        points={batch.sgReadings.map((r) => ({ t: Date.parse(r.date), v: Number(r.sg) }))}
        color={colors.primary}
        precision={3}
      />
    </View>
  );
}

export function FermentationTrendsSection() {
  const theme = useAppTheme();
  const query = useQuery({
    queryKey: insightKeys.fermentation,
    queryFn: insightsApi.getFermentationTrends,
    meta: { silentErrors: true },
  });
  const fermentationTrends = query.data;

  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  const stats = fermentationTrends ? fermentationSummary(fermentationTrends) : null;

  return (
    <View style={styles.section}>
      <AppText style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Fermentation Trends
      </AppText>

      <SectionStatus query={query} />

      {stats && (
        <View style={styles.statsContainer}>
          <View style={styles.statsRow}>
            <Metric value={formatNumber(stats.totalReadings)} label="Total Readings" />
            <Metric
              value={stats.avgABV === null ? '—' : stats.avgABV.toFixed(1) + '%'}
              label="Avg ABV"
            />
          </View>
        </View>
      )}

      {fermentationTrends && <GravityHistory trends={fermentationTrends} />}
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
  statsContainer: { gap: 0 },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  chartContainer: { paddingVertical: 12 },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  batchSelector: {
    marginBottom: 16,
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  dropdownButtonText: { flexShrink: 1, fontSize: 16, fontWeight: '500' },
  dropdownArrow: {
    fontSize: 12,
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownMenu: {
    maxHeight: '75%',
    maxWidth: '90%',
    borderRadius: 8,
    padding: 8,
    minWidth: 200,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  dropdownItem: {
    padding: 12,
    borderRadius: 8,
  },
  dropdownItemSelected: {},
  dropdownItemText: {
    fontSize: 16,
    fontWeight: '500',
  },
  batchInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  chartWrapper: { alignItems: 'center' },
});
