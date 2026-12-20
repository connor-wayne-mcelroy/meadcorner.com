import { BatchIngredient } from '@/api/batchIngredients';
import { useBatchId } from '@/screens/BatchDetails/hooks/useBatchId';
import { getCategoryIcon } from '@/utils/categoryIcons';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useCreateNutrientAddition } from '../../Journal/ExpandableFAB/CreateIngredientForm/useCreateNutrientAddition';
import { useNutrientAdditionsQuery } from '../../Journal/JournalTimeline/useTimelineData/useNutrientAdditionsQuery';
import { UpdateBatchIngredientModal } from './UpdateBatchIngredientModal';
import { useBatchIngredients } from './hooks/useBatchIngredients';

export function IngredientsSection() {
  const theme = useAppTheme();
  const [selectedIngredient, setSelectedIngredient] = useState<BatchIngredient | null>(null);
  const [addedIngredientIds, setAddedIngredientIds] = useState<Set<number>>(new Set());

  const batchId = useBatchId();
  const { data: ingredients = [], isLoading, isError, refetch } = useBatchIngredients(batchId);
  const { data: journalIngredients } = useNutrientAdditionsQuery(batchId);
  const createNutrientAdditionMutation = useCreateNutrientAddition(batchId);

  const loadingIngredientId = createNutrientAdditionMutation.isPending
    ? createNutrientAdditionMutation.variables.ingredientId
    : null;
  const handleQuickAdd = (ingredient: BatchIngredient) => {
    if (createNutrientAdditionMutation.isPending) return;

    const payload = {
      ingredientId: ingredient.ingredientId,
      amount: ingredient.amount,
      unitId: ingredient.unitId,
      date: new Date().toISOString(),
      note: ingredient.notes || '',
    };

    createNutrientAdditionMutation.mutate(payload, {
      onSuccess: () => {
        setAddedIngredientIds((prev) => new Set(prev).add(ingredient.ingredientId));
      },
    });
  };

  const isInJournal = (ingredient: BatchIngredient) => {
    return (
      journalIngredients?.some((ji) => ji.ingredientId === ingredient.ingredientId) ||
      addedIngredientIds.has(ingredient.ingredientId)
    );
  };

  // Clean up local state when data refreshes
  useEffect(() => {
    if (journalIngredients?.length) {
      setAddedIngredientIds((prev) => {
        const newSet = new Set(prev);
        // Remove any ingredient IDs that are now actually in the journal
        journalIngredients.forEach((ji) => {
          newSet.delete(ji.ingredientId);
        });
        return newSet.size === prev.size ? prev : newSet;
      });
    }
  }, [journalIngredients]);

  return (
    <View style={styles.container}>
      <View style={styles.heading}>
        <AppText variant="title">Ingredients</AppText>
        {isLoading ? (
          <ActivityIndicator />
        ) : isError && !ingredients.length ? (
          <TouchableOpacity accessibilityRole="button" onPress={() => void refetch()}>
            <AppText variant="body" style={{ color: theme.colors.primary }}>
              Couldn’t load ingredients. Tap to retry.
            </AppText>
          </TouchableOpacity>
        ) : (
          !ingredients.length && (
            <AppText variant="caption">
              Tap + to plan your recipe. Record what you actually use in the journal.
            </AppText>
          )
        )}
      </View>
      {ingredients.map((ingredient, index) => (
        <TouchableOpacity
          key={ingredient.id}
          style={[
            styles.ingredientItem,
            index < ingredients.length - 1 && [
              styles.borderBottom,
              { borderBottomColor: theme.colors.divider },
            ],
          ]}
          onPress={() => setSelectedIngredient(ingredient)}
          activeOpacity={0.7}
        >
          <Icon
            name={getCategoryIcon(ingredient.categoryName)}
            type="material"
            color={theme.colors.primary}
            size={20}
            style={styles.icon}
          />
          <View style={styles.ingredientDetails}>
            <AppText style={[styles.ingredientName, { color: theme.colors.text }]}>
              {ingredient.ingredientName}
            </AppText>
            <AppText style={[styles.ingredientAmount, { color: theme.colors.muted }]}>
              {ingredient.amount} {ingredient.unitName}
            </AppText>
            {ingredient.notes && (
              <AppText style={[styles.ingredientNotes, { color: theme.colors.muted }]}>
                {ingredient.notes}
              </AppText>
            )}
          </View>
          {journalIngredients && !isInJournal(ingredient) && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={'Log ' + ingredient.ingredientName + ' in journal'}
              onPress={() => handleQuickAdd(ingredient)}
              style={[
                styles.quickAddIcon,
                loadingIngredientId === ingredient.ingredientId && styles.quickAddIconDisabled,
              ]}
              disabled={loadingIngredientId !== null}
              activeOpacity={0.6}
            >
              {loadingIngredientId === ingredient.ingredientId ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <Icon name="playlist-add" type="material" color={theme.colors.success} size={20} />
              )}
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      ))}
      {selectedIngredient && (
        <UpdateBatchIngredientModal
          visible
          onClose={() => setSelectedIngredient(null)}
          batchId={batchId}
          batchIngredient={selectedIngredient}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
  },
  heading: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, gap: 8 },
  ingredientItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  borderBottom: {
    borderBottomWidth: 1,
  },
  icon: {
    marginRight: 12,
    marginTop: 2,
  },
  ingredientDetails: {
    flex: 1,
    marginRight: 8,
  },
  quickAddIcon: {
    padding: 4,
    borderRadius: 12,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 44,
    minHeight: 44,
  },
  quickAddIconDisabled: {
    opacity: 0.5,
  },
  ingredientName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  ingredientAmount: {
    fontSize: 14,
    lineHeight: 20,
  },
  ingredientNotes: {
    fontSize: 14,
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 20,
  },
});
