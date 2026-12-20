import { decimal } from '@/utils/decimal';
import { useCalculation } from '../Calculator';
import { BatchSelectorModal } from '@/components/BatchSelectorModal';
import type { DoseStep } from '@/hooks/reminders/addDoseReminders';
import { saveDoseReminders } from '@/hooks/reminders/saveDoseReminders';
import { useAddTOSNAToBatch } from '@/hooks/useAddTOSNAToBatch';
import { useMe } from '@/hooks/useMe';
import type { MeadBatch } from '@/api/batches';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';
import { gallonsToLiters } from '@/utils/volumeUtils';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import React, { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import { calculateTOSNA30 } from './calculations';
import { tosna30CalculatorSchema } from './constants';
import { InfoSection } from './InfoSection';
import { InputFields } from './InputFields';
import { ResultsSection } from './ResultsSection';
import { TOSNA30CalculatorData, TOSNA30Result } from './types';

export function TOSNA30Calculator() {
  const theme = useAppTheme();
  const { data: user, isLoading: loadingUser } = useMe();
  const { data: units = [], isLoading: loadingUnits } = useUnits();
  const [batchSelectorVisible, setBatchSelectorVisible] = useState(false);
  // True from the recipe save until the reminders are saved too, so Add to
  // Batch can't start a second set while the first is still going.
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const { addTOSNAToBatchAsync, isAdding } = useAddTOSNAToBatch();

  const methods = useForm<TOSNA30CalculatorData>({
    resolver: zodResolver(tosna30CalculatorSchema),
    defaultValues: {
      batchVolume: '',
      originalGravity: '',
      yeastNutrientFactor: '9',
      volumeUnitId: user?.preferredVolumeUnitId ?? undefined,
    },
  });

  const { control, handleSubmit, watch, setValue } = methods;

  const { result, setResult } = useCalculation<TOSNA30CalculatorData, TOSNA30Result>(watch);
  const watchedVolumeUnitId = watch('volumeUnitId');
  const volumeUnit =
    units.find((unit) => unit.id === (watchedVolumeUnitId ?? user?.preferredVolumeUnitId)) ??
    units.find((unit) => unit.key === 'liters');

  const onSubmit = (data: TOSNA30CalculatorData) => {
    const batchVolume = decimal(data.batchVolume);
    const originalGravity = decimal(data.originalGravity);
    const yeastNutrientFactor = decimal(data.yeastNutrientFactor);

    // Convert volume to liters if needed
    let batchVolumeLiters = batchVolume;
    if (volumeUnit?.key === 'gallons') {
      batchVolumeLiters = gallonsToLiters(batchVolume);
    }

    Keyboard.dismiss();
    const calculatedResult = calculateTOSNA30(
      batchVolumeLiters,
      originalGravity,
      yeastNutrientFactor
    );
    setResult(calculatedResult);
  };

  const clearResult = () => {
    methods.reset();
    setResult(null);
  };

  const handleAddToBatch = () => {
    if (result) {
      setBatchSelectorVisible(true);
    }
  };

  const handleBatchSelected = async (batch: MeadBatch) => {
    if (!result || savingRef.current) return;

    savingRef.current = true;
    setSaving(true);
    try {
      await addScheduleToBatch(batch, result);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const addScheduleToBatch = async (batch: MeadBatch, result: TOSNA30Result) => {
    // Add the TOSNA data to the batch first. The hook reports a failure, and
    // then there's no recipe for the reminders to follow.
    try {
      await addTOSNAToBatchAsync({ batch, tosnaResult: result });
    } catch {
      return;
    }

    // Save each feeding as a reminder on the batch (shown in its "Next up"
    // list), with a local notification when it's due.
    const steps: DoseStep[] = result.feedingSchedule.map((feeding) => ({
      day: feeding.day,
      message: `${feeding.description}: add ${feeding.amount_g.toFixed(2)}g Fermaid-O (TOSNA)`,
    }));

    await saveDoseReminders(batch, steps, 'TOSNA feedings');
  };

  const handleNutrientFactorChange = (value: string) => {
    setValue('yeastNutrientFactor', value);
  };

  const handleVolumeUnitChange = (unitId: number) => {
    setValue('volumeUnitId', unitId);
  };

  if (loadingUser || loadingUnits)
    return (
      <AppText variant="caption" style={{ padding: 20 }}>
        Loading units…
      </AppText>
    );
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <AppText style={[styles.description, { color: theme.colors.muted }]}>
          Estimate nutrient additions for your batch using TOSNA 3.0.
        </AppText>

        <InputFields
          control={control}
          volumeUnit={volumeUnit}
          selectedNutrientFactor={watch('yeastNutrientFactor')}
          onNutrientFactorChange={handleNutrientFactorChange}
          onVolumeUnitChange={handleVolumeUnitChange}
          units={units}
        />

        <ActionButton
          title="Calculate TOSNA 3.0"
          onPress={handleSubmit(onSubmit)}
          buttonStyle={styles.calculateButton}
          containerStyle={styles.calculateButtonContainer}
        />

        {result && (
          <ResultsSection
            result={result}
            onAddToBatch={handleAddToBatch}
            onClear={clearResult}
            isAdding={isAdding || saving}
          />
        )}

        <InfoSection />
      </ScrollView>

      <BatchSelectorModal
        visible={batchSelectorVisible}
        onClose={() => setBatchSelectorVisible(false)}
        onSelect={handleBatchSelected}
        title="Add TOSNA 3.0 to Recipe"
        searchPlaceholder="Search batches to add TOSNA ingredients..."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
  },
  description: {
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  calculateButton: {
    borderRadius: 8,
    paddingVertical: 12,
  },
  calculateButtonContainer: {
    marginBottom: 16,
  },
});
