import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TOSNA30Result } from './types';

interface ResultsSectionProps {
  result: TOSNA30Result;
  onAddToBatch: () => void;
  onClear: () => void;
  isAdding: boolean;
}

export function ResultsSection({ result, onAddToBatch, onClear, isAdding }: ResultsSectionProps) {
  const theme = useAppTheme();

  return (
    <View style={[
      styles.resultContainer, { borderColor: theme.colors.divider }
    ]}>
      <AppText style={[styles.resultTitle, { color: theme.colors.text }]}>Results</AppText>

      <View style={styles.resultSection}>
        <AppText style={[styles.sectionTitle, { color: theme.colors.text }]}>YAN Requirements</AppText>
        <View style={styles.resultRow}>
          <AppText style={[styles.resultLabel, { color: theme.colors.muted }]}>YAN per Liter:</AppText>
          <AppText style={[styles.resultValue, { color: theme.colors.text }]}>{result.yanPerLiter.toFixed(1)} mg/L</AppText>
        </View>
        <View style={styles.resultRow}>
          <AppText style={[styles.resultLabel, { color: theme.colors.muted }]}>Total YAN:</AppText>
          <AppText style={[styles.resultValue, { color: theme.colors.text }]}>{result.totalYAN_mg.toFixed(1)} mg</AppText>
        </View>
      </View>

      <View style={styles.resultSection}>
        <AppText style={[styles.sectionTitle, { color: theme.colors.text }]}>Go-Ferm</AppText>
        <View style={styles.resultRow}>
          <AppText style={[styles.resultLabel, { color: theme.colors.muted }]}>Amount:</AppText>
          <AppText style={[styles.resultValue, { color: theme.colors.text }]}>{result.goFermAmount_g.toFixed(1)}g</AppText>
        </View>
        <View style={styles.resultRow}>
          <AppText style={[styles.resultLabel, { color: theme.colors.muted }]}>YAN Provided:</AppText>
          <AppText style={[styles.resultValue, { color: theme.colors.text }]}>{result.goFermYAN_mg.toFixed(1)} mg</AppText>
        </View>
      </View>

      <View style={styles.resultSection}>
        <AppText style={[styles.sectionTitle, { color: theme.colors.text }]}>Fermaid-O</AppText>
        <View style={styles.resultRow}>
          <AppText style={[styles.resultLabel, { color: theme.colors.muted }]}>Total Amount:</AppText>
          <AppText style={[styles.resultValue, { color: theme.colors.text }]}>{result.fermaidO_total_g.toFixed(2)}g</AppText>
        </View>
        <View style={styles.resultRow}>
          <AppText style={[styles.resultLabel, { color: theme.colors.muted }]}>Per Feeding:</AppText>
          <AppText style={[styles.resultValue, { color: theme.colors.text }]}>{result.fermaidO_per_feeding_g.toFixed(2)}g</AppText>
        </View>
      </View>

      <View style={styles.resultSection}>
        <AppText style={[styles.sectionTitle, { color: theme.colors.text }]}>Feeding Schedule</AppText>
        {result.feedingSchedule.map((feeding, index) => (
          <View key={index} style={styles.feedingRow}>
            <View style={styles.feedingDayContainer}>
              <AppText style={[styles.feedingDay, { color: theme.colors.text }]}>Day {feeding.day}</AppText>
              <AppText style={[styles.feedingDescription, { color: theme.colors.muted }]}>{feeding.description}</AppText>
            </View>
            <AppText style={[styles.feedingAmount, { color: theme.colors.primary }]}>
              {feeding.amount_g.toFixed(2)}g
            </AppText>
          </View>
        ))}
      </View>

      <ActionButton
        title="Add to Recipe"
        onPress={onAddToBatch}
        loading={isAdding}
        disabled={isAdding}
        icon={{
          name: 'add',
          type: 'material',
          size: 20,
          color: theme.colors.onPrimary
        }}
      />
      <ActionButton
        title="Clear & Recalculate"
        onPress={onClear}
        variant="outline"
        containerStyle={styles.actionButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  resultContainer: { paddingVertical: 14, borderTopWidth: 1, marginTop: 10 },
  resultTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  resultSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  resultLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  resultValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  feedingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingVertical: 4,
  },
  feedingDayContainer: {
    flex: 1,
  },
  feedingDay: {
    fontSize: 14,
    fontWeight: '600',
  },
  feedingDescription: {
    fontSize: 12,
    marginTop: 2,
  },
  feedingAmount: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  actionButton: {
    flex: 1,
  },
});
