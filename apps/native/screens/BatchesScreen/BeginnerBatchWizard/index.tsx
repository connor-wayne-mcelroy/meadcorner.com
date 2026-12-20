import { updateBatch } from '@/api/batches';
import { getIngredients } from '@/api/ingredients';
import { useMe } from '@/hooks/useMe';
import type { Unit } from '@/api/units';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';
import { useCreateBatch } from '@/screens/BatchesScreen/CreateBatch/useCreateBatch';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { Icon } from '@/components/ui/Icon';
import { ActionButton } from '@/components/ui/Actions';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { OptionCard } from './components/OptionCard';
import { StepDots } from './components/StepDots';
import { PRESETS, UNIT_SYSTEM_OPTIONS } from './constants';
import { starterPlan, starterRows } from '@meadcorner/brewing/recipe';
import { addBatchIngredient } from '@/api/batchIngredients';
import type { BeginnerPreset, BeginnerVolumeUnit, Step } from './types';

export function BeginnerBatchWizardModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useAppTheme();

  const [step, setStep] = useState<Step>(0);
  const [preset, setPreset] = useState<BeginnerPreset>('traditional');
  const [volumeUnit, setVolumeUnit] = useState<BeginnerVolumeUnit>('gallons');
  const [isCreating, setIsCreating] = useState(false);

  const { data: user } = useMe();
  const { data: units = [] } = useUnits();
  const { data: ingredients = [], isLoading: loadingIngredients } = useQuery({
    queryKey: ['ingredients'],
    queryFn: getIngredients,
  });
  const createBatchMutation = useCreateBatch();
  const plan = useMemo(() => starterPlan(preset, volumeUnit), [preset, volumeUnit]);
  const { name, description, gallons, recipeInstructions } = plan;

  // Find the preferred unit based on wizard selection
  const preferredUnit = useMemo(() => {
    const overrideUnit = volumeUnit
      ? units.find((u: Unit) => u.key === volumeUnit)
      : undefined;
    const byId = user?.preferredVolumeUnitId
      ? units.find((u) => u.id === user.preferredVolumeUnitId)
      : undefined;
    const byKey = units.find((u: Unit) => u.key === 'gallons' || u.key === 'liters');
    return overrideUnit ?? byId ?? byKey;
  }, [volumeUnit, units, user?.preferredVolumeUnitId]);

  const goBack = () => setStep((s) => (s > 0 ? ((s - 1) as Step) : s));
  const goNext = () => setStep((s) => (s < 2 ? ((s + 1) as Step) : s));

  const handleCreateBatch = async () => {
    if (!preferredUnit || loadingIngredients) {
      return;
    }

    setIsCreating(true);

    try {
      // Build batch payload (recipeInstructions not included in create schema)
      const batchPayload = {
        name,
        description,
        gallons,
        startDate: new Date().toISOString(),
        preferredVolumeUnitId: preferredUnit.id,
      };

      // Create the batch
      const batch = await createBatchMutation.mutateAsync(batchPayload);

      // Update the batch with recipe instructions (must be done after creation)
      await updateBatch(batch.id, { recipeInstructions });

      // Add ingredients to the batch
      try {
        for (const row of starterRows(plan, ingredients, units)) {
          await addBatchIngredient(batch.id, row);
        }
      } catch (error) {
        // Ingredients are optional; batch creation succeeded
        console.warn('Failed to add ingredients:', error);
      }

      // Close wizard and navigate to batch
      onClose();
      router.push({
        pathname: '/(app)/(batches)/[id]',
        params: { id: String(batch.id) },
      });
    } catch {
      // Error is handled by useCreateBatch's error handler
      setIsCreating(false);
    }
  };

  if (isCreating || !preferredUnit) {
    return (
      <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
        <View style={[styles.wizardContainer, { backgroundColor: theme.colors.background }]}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <AppText style={[styles.loadingText, { color: theme.colors.muted }]}>
              Creating your beginner batch...
            </AppText>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <View style={[styles.wizardContainer, { backgroundColor: theme.colors.background }]}>
        <ScrollView contentContainerStyle={styles.wizardContent} showsVerticalScrollIndicator={false}>
          <View style={styles.wizardHeader}>
            <View style={[styles.magicPill, { backgroundColor: theme.colors.primary }]}>
              <Icon name="auto-awesome" type="material" size={18} color={theme.colors.surface} />
              <AppText style={[styles.magicPillText, { color: theme.colors.surface }]}>Beginner Batch Wizard</AppText>
            </View>

            <AppText style={[styles.wizardTitle, { color: theme.colors.text }]}>
              Build your first batch in 3 steps
            </AppText>
            <AppText style={[styles.wizardSubtitle, { color: theme.colors.muted }]}>
              Choose a flavor and batch size, then review the recipe before saving.
            </AppText>
            <StepDots step={step} />
          </View>

          {step === 0 ? (
            <View style={styles.stepContent}>
              <AppText style={[styles.cardTitle, { color: theme.colors.text }]}>Pick a recipe</AppText>
              <AppText style={[styles.cardBody, { color: theme.colors.muted }]}>
                Each recipe makes a still mead. You can edit the recipe after saving.
              </AppText>
              <View style={{ marginTop: 12 }}>
                {PRESETS.map((p) => (
                  <OptionCard
                    key={p.id}
                    title={p.title}
                    subtitle={p.blurb}
                    selected={preset === p.id}
                    onPress={() => setPreset(p.id)}
                    iconName={p.icon}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {step === 1 ? (
            <View style={styles.stepContent}>
              <AppText style={[styles.cardTitle, { color: theme.colors.text }]}>Choose your batch size</AppText>
              <AppText style={[styles.cardBody, { color: theme.colors.muted }]}>
                The ingredient amounts change with the size you choose.
              </AppText>
              <View style={{ marginTop: 12 }}>
                {UNIT_SYSTEM_OPTIONS.map((o) => (
                  <OptionCard
                    key={o.unit}
                    title={o.title}
                    subtitle={o.sub}
                    selected={volumeUnit === o.unit}
                    onPress={() => setVolumeUnit(o.unit)}
                    iconName={o.icon}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {step === 2 ? (
            <View style={styles.stepContent}>
              <View style={styles.reviewHeader}>
                <View style={{ flex: 1 }}>
                  <AppText style={[styles.cardTitle, { color: theme.colors.text }]}>Your recipe</AppText>
                  <AppText style={[styles.cardBody, { color: theme.colors.muted }]}>
                    The full recipe will be saved with your new batch.
                  </AppText>
                </View>
                <View style={[styles.badge, { backgroundColor: theme.colors.primary }]}>
                  <AppText style={[styles.badgeText, { color: theme.colors.surface }]}>READY</AppText>
                </View>
              </View>

              <ScrollView
                style={[styles.notePreview, { borderColor: theme.colors.divider }]}
                nestedScrollEnabled
                showsVerticalScrollIndicator
              >
                <AppText
                  style={[
                    styles.notePreviewText,
                    { color: theme.colors.muted, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
                  ]}
                >
                  {recipeInstructions}
                </AppText>
              </ScrollView>

              <ActionButton
                title="Create this beginner batch"
                onPress={handleCreateBatch}
                buttonStyle={styles.primaryButton}
                containerStyle={{ marginTop: 12 }}
                loading={isCreating}
                disabled={isCreating || loadingIngredients}
                icon={<Icon name="auto-awesome" type="material" color={theme.colors.onPrimary} style={{ marginRight: 8 }} />}
              />
            </View>
          ) : null}
        </ScrollView>

        <View style={[styles.footer, { borderTopColor: theme.colors.divider, backgroundColor: theme.colors.surface }]}>
          <View style={styles.footerRow}>
            <ActionButton title={step === 0 ? 'Close' : 'Back'} variant="clear" onPress={step === 0 ? onClose : goBack} />
            {step !== 2 && (
              <ActionButton
                title="Next"
                onPress={goNext}
                buttonStyle={styles.nextButton}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wizardContainer: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  loadingText: { marginTop: 16, fontSize: 16 },
  wizardContent: { padding: 20, paddingBottom: 24 },
  wizardHeader: { paddingTop: 8, paddingBottom: 16 },
  magicPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  magicPillText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  wizardTitle: { fontSize: 24, fontWeight: '800', marginTop: 10, lineHeight: 28 },
  wizardSubtitle: { marginTop: 8, fontSize: 14, lineHeight: 20 },
  stepContent: { marginTop: 8 },
  cardTitle: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  cardBody: { fontSize: 14, lineHeight: 20 },
  reviewHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  notePreview: { maxHeight: 300, paddingVertical: 14, borderBottomWidth: 1 },
  notePreviewText: { fontSize: 12, lineHeight: 16 },
  primaryButton: { borderRadius: 12, paddingVertical: 12 },
  footer: { borderTopWidth: 1, padding: 12 },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nextButton: { borderRadius: 12, paddingHorizontal: 18, paddingVertical: 12 },
});
