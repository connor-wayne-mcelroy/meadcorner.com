import { refreshRecipe } from '@/utils/insightQueries';
import { addBatchIngredient } from '@/api/batchIngredients';
import { getIngredients } from '@/api/ingredients';
import { MeadBatch } from '@/api/batches';
import type { Ingredient } from '@/api/ingredients';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useErrorHandler } from './useErrorHandler';

import type { TOSNA30Result } from '@/screens/Tools/TOSNA30Calculator/types';
export function useAddTOSNAToBatch() {
  const handleError = useErrorHandler();
  const queryClient = useQueryClient();

  // Get ingredients to find Go-Ferm and Fermaid-O
  const { data: allIngredients = [] } = useQuery({
    queryKey: ['ingredients'],
    queryFn: getIngredients,
  });

  // Get units to find grams unit
  const { data: units = [] } = useUnits();

  const addTOSNAToBatchMutation = useMutation({
    mutationFn: async ({
      batch,
      tosnaResult,
    }: {
      batch: MeadBatch;
      tosnaResult: TOSNA30Result;
    }) => {
      // Find the required ingredients by key
      const goFerm = allIngredients.find((ing: Ingredient) => ing.key === 'goferm');
      const fermaidO = allIngredients.find((ing: Ingredient) => ing.key === 'fermaido');

      if (!goFerm) {
        throw new Error(
          'Go-Ferm ingredient not found. Please add Go-Ferm to your ingredients first. You can add it in the Ingredients section.'
        );
      }

      if (!fermaidO) {
        throw new Error(
          'Fermaid-O ingredient not found. Please add Fermaid-O to your ingredients first. You can add it in the Ingredients section.'
        );
      }

      // Find grams unit by key
      const gramsUnit = units.find((unit) => unit.key === 'grams');

      if (!gramsUnit) {
        throw new Error(
          'Grams unit not found. Please ensure the grams unit is available in your units list.'
        );
      }

      const ingredients = [];

      // Add Go-Ferm to recipe
      if (tosnaResult.goFermAmount_g > 0) {
        ingredients.push({
          ingredientId: goFerm.id,
          unitId: gramsUnit.id,
          amount: Math.round(tosnaResult.goFermAmount_g * 100) / 100, // Round to 2 decimal places
          notes: `TOSNA 3.0 - Pitch day addition (${tosnaResult.goFermYAN_mg.toFixed(1)} mg YAN)`,
        });
      }

      // Add Fermaid-O to recipe with feeding schedule in notes
      if (tosnaResult.fermaidO_total_g > 0) {
        const feedingScheduleText = tosnaResult.feedingSchedule
          .map(
            (feeding) =>
              `Day ${feeding.day}: ${feeding.amount_g.toFixed(2)}g (${feeding.description})`
          )
          .join('\n');

        ingredients.push({
          ingredientId: fermaidO.id,
          unitId: gramsUnit.id,
          amount: Math.round(tosnaResult.fermaidO_total_g * 100) / 100, // Round to 2 decimal places
          notes: `TOSNA 3.0 - Total amount for scheduled feedings:\n${feedingScheduleText}`,
        });
      }

      // Add all ingredients to recipe
      const results = [];
      for (const ingredient of ingredients) {
        const result = await addBatchIngredient(batch.id, ingredient);
        results.push(result);
      }

      return results;
    },
    // A later request may fail after some ingredients have been saved.
    onSettled: (_result, _error, { batch }) => refreshRecipe(queryClient, batch.id),
    onError: (error) => {
      handleError(error);
    },
  });

  return {
    addTOSNAToBatch: addTOSNAToBatchMutation.mutate,
    // Resolves once the recipe is saved; rejects (after onError) if it isn't.
    addTOSNAToBatchAsync: addTOSNAToBatchMutation.mutateAsync,
    isAdding: addTOSNAToBatchMutation.isPending,
  };
}
