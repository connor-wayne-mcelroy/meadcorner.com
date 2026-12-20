import type { MeadBatch } from '@/api/batches';
import { useBatches } from '@/screens/BatchesScreen/BatchesList/useBatches';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { LabelCard } from './LabelCard';
import { UploadLabelDialog } from './UploadLabelDialog';
import { usePrintLabels } from './usePrintLabels';

const MAX_PER_BATCH = 25;
const MAX_TOTAL = 100;

export function LabelsScreen() {
  const theme = useAppTheme();
  const { data, isLoading, error: queryError, refetch } = useBatches();
  const batches = useMemo(() => data ?? [], [data]);
  // A failed background refresh keeps the cached list: only show the error
  // when there is nothing to show.
  const error = data ? null : queryError;
  const { handlePrintLabels, isPrinting } = usePrintLabels();

  const [selectedForEdit, setSelectedForEdit] = useState<MeadBatch | null>(null);
  const [counts, setCounts] = useState<Record<number, number>>({});

  const { withLabels, withoutLabels } = useMemo(() => {
    const withLabels = batches.filter((b) => Boolean(b.labelUrl));
    const withoutLabels = batches.filter((b) => !b.labelUrl);
    return { withLabels, withoutLabels };
  }, [batches]);

  const total = useMemo(
    () => Object.values(counts).reduce((s, n) => s + (Number.isFinite(n) ? n : 0), 0),
    [counts],
  );

  const setCount = (batchId: number, value: number) => {
    setCounts((prev) => ({
      ...prev,
      [batchId]: Math.max(0, Math.min(MAX_PER_BATCH, Math.floor(value || 0))),
    }));
  };

  const clearAll = () => setCounts({});

  const handlePrint = async () => {
    const items = withLabels
      .map((b) => ({ batchId: b.id, count: counts[b.id] || 0 }))
      .filter((i) => i.count > 0);

    if (items.length === 0) {
      Alert.alert('No Labels Selected', 'Set at least one quantity to print.');
      return;
    }

    if (total > MAX_TOTAL) {
      Alert.alert(
        'Too Many Labels',
        `You can print up to ${MAX_TOTAL} labels at once. Reduce quantities to continue.`,
      );
      return;
    }

    try {
      await handlePrintLabels(items);
    } catch {
      // usePrintLabels and sharePdfBlob have already told the user.
      return;
    }
    clearAll();
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.errorContainer}>
          <AppText style={[styles.errorText, { color: theme.colors.error }]}>
            {error instanceof Error ? error.message : 'Failed to load labels'}
          </AppText>
          <ActionButton title="Retry" onPress={() => refetch()} buttonStyle={styles.retryButton} />
        </View>
      </View>
    );
  }


  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Floating Action Bar */}
      {withLabels.length > 0 && total > 0 && (
        <View
          style={[
            styles.actionBar,
            {
              backgroundColor: theme.colors.surface,
              borderTopColor: theme.colors.divider,
              shadowColor: theme.colors.text,
            },
          ]}
        >
          <TouchableOpacity
            onPress={clearAll}
            disabled={isPrinting}
            style={[styles.clearButton, { opacity: isPrinting ? 0.5 : 1 }]}
          >
            <AppText style={[styles.clearButtonText, { color: theme.colors.muted }]}>Clear</AppText>
          </TouchableOpacity>
          <View style={[styles.printButtonContainer, { flex: 1 }]}>
            <ActionButton
              title={isPrinting ? 'Generating...' : `Print ${total} label${total !== 1 ? 's' : ''}`}
              onPress={handlePrint}
              disabled={isPrinting || total === 0 || total > MAX_TOTAL}
              buttonStyle={[
                styles.printButton,
                {
                  backgroundColor:
                    total === 0 || total > MAX_TOTAL ? theme.colors.muted : theme.colors.primary,
                },
              ]}
              titleStyle={styles.printButtonText}
              loading={isPrinting}
            />
          </View>
        </View>
      )}

      {/* Warning if over limit */}
      {total > MAX_TOTAL && (
        <View
          style={[
            styles.warningBanner,
            { borderLeftColor: theme.colors.warning, borderLeftWidth: 2 },
          ]}
        >
          <AppText style={[styles.warningText, { color: theme.colors.warning }]}>
            You can print up to {MAX_TOTAL} labels at once. Reduce quantities to continue.
          </AppText>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          withLabels.length > 0 && total > 0 && { paddingBottom: 80 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetch}
            tintColor={theme.colors.primary}
          />
        }
      >
        {batches.length === 0 ? (
          <View style={styles.emptyContainer}>
            <AppText style={[styles.emptyText, { color: theme.colors.muted }]}>
              You don&apos;t have any batches yet.{'\n'}Create a batch first to start managing
              labels.
            </AppText>
          </View>
        ) : (
          <>
            {withLabels.length === 0 ? (
              <View style={styles.emptyContainer}>
                <AppText style={[styles.emptyText, { color: theme.colors.muted }]}>
                  You don&apos;t have any labels yet.{'\n'}Add a label to a batch below.
                </AppText>
              </View>
            ) : (
              <>
                {withLabels.map((item) => (
                  <LabelCard
                    key={item.id}
                    batch={item}
                    count={counts[item.id] || 0}
                    onCountChange={(value) => setCount(item.id, value)}
                    onEdit={() => setSelectedForEdit(item)}
                    onOpen={() => setSelectedForEdit(item)}
                    maxPerBatch={MAX_PER_BATCH}
                  />
                ))}
              </>
            )}

            {withoutLabels.length > 0 && (
              <>
                {withLabels.length > 0 && (
                  <View
                    style={[
                      styles.divider,
                      {
                        backgroundColor: theme.colors.subtle,
                      },
                    ]}
                  />
                )}
                <View style={styles.sectionHeader}>
                  <AppText style={[styles.sectionTitle, { color: theme.colors.text }]}>
                    Batches without labels
                  </AppText>
                  <AppText style={[styles.sectionCount, { color: theme.colors.muted }]}>
                    ({withoutLabels.length})
                  </AppText>
                </View>
                {withoutLabels.map((item) => (
                  <LabelCard
                    key={item.id}
                    batch={item}
                    count={0}
                    onCountChange={() => {}}
                    onEdit={() => setSelectedForEdit(item)}
                    onOpen={() => {}}
                    maxPerBatch={MAX_PER_BATCH}
                    showAddButton={true}
                    onAdd={() => setSelectedForEdit(item)}
                  />
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>

      {selectedForEdit && (
        <UploadLabelDialog
          batch={selectedForEdit}
          open={Boolean(selectedForEdit)}
          onClose={() => setSelectedForEdit(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  errorText: {
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  actionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 10,
  },
  clearButton: {
    paddingVertical: 12,
    paddingRight: 16,
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  printButtonContainer: {
    marginLeft: 8,
  },
  printButton: {
    paddingVertical: 14,
    borderRadius: 8,
  },
  printButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  warningBanner: {
    padding: 12,
    marginHorizontal: 16,
    marginTop: 8,
  },
  warningText: {
    fontSize: 14,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  divider: {
    height: 1,
    marginVertical: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  sectionCount: {
    fontSize: 14,
    marginLeft: 8,
  },
});
