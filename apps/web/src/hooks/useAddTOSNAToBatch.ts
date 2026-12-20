import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addBatchIngredient } from '../api/batchIngredients';
import { getIngredients } from '../api/ingredients';
import { useUnits } from '../pages/batch-details/useUnits';
import type { MeadBatch } from '../api/batches';
import type { TOSNA30Result } from '../schemas/tosnaCalculator';
import type { CreateBatchIngredient } from '../schemas/batchIngredients';

interface AddTOSNAToBatchParams {
  batch: MeadBatch;
  tosnaResult: TOSNA30Result;
}

// Lets the calculator page tell a save is still running (see useIsMutating).
export const ADD_TOSNA_MUTATION_KEY = ['add-tosna-to-batch'];

export function useAddTOSNAToBatch() {
  const queryClient = useQueryClient();
  
  // Get ingredients to find Go-Ferm and Fermaid-O
  const ingredientsQuery = useQuery({
    queryKey: ['ingredients'],
    queryFn: getIngredients,
  });
  const allIngredients = ingredientsQuery.data ?? [];

  // Get units to find grams unit
  const unitsQuery = useUnits();
  const units = unitsQuery.data ?? [];

  const addTOSNAToBatchMutation = useMutation({
    mutationKey: ADD_TOSNA_MUTATION_KEY,
    mutationFn: async ({ batch, tosnaResult }: AddTOSNAToBatchParams) => {
      // Find the required ingredients by key
      const goFerm = allIngredients.find((ing) => ing.key === 'goferm');
      const fermaidO = allIngredients.find((ing) => ing.key === 'fermaido');

      if (!goFerm) {
        throw new Error('Go-Ferm ingredient not found. Please add Go-Ferm to your ingredients first. You can add it in the Ingredients section.');
      }

      if (!fermaidO) {
        throw new Error('Fermaid-O ingredient not found. Please add Fermaid-O to your ingredients first. You can add it in the Ingredients section.');
      }

      // Find grams unit by key
      const gramsUnit = units.find(unit => unit.key === 'grams');

      if (!gramsUnit) {
        throw new Error('Grams unit not found. Please ensure the grams unit is available in your units list.');
      }

      const ingredients: CreateBatchIngredient[] = [];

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
          .map(feeding => `Day ${feeding.day}: ${feeding.amount_g.toFixed(2)}g (${feeding.description})`)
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
    onSuccess: (_, { batch }) => {
      // Invalidate the specific batch's ingredients query to refresh the UI
      queryClient.invalidateQueries({ 
        queryKey: ['batchIngredients', batch.id] 
      });
      
      // Also invalidate the batch details query in case it includes ingredient info
      queryClient.invalidateQueries({ 
        queryKey: ['batch', batch.id] 
      });
    },
    onError: (error) => {
      console.error('Error adding TOSNA to batch:', error);
    },
  });

  return {
    addTOSNAToBatch: addTOSNAToBatchMutation.mutate,
    isPending: addTOSNAToBatchMutation.isPending,
    // The mutation looks ingredients and units up when it runs, so don't
    // offer to save until both have loaded.
    isReady: ingredientsQuery.isSuccess && unitsQuery.isSuccess,
    loadFailed: ingredientsQuery.isError || unitsQuery.isError,
    retryLoad: () => {
      if (ingredientsQuery.isError) void ingredientsQuery.refetch();
      if (unitsQuery.isError) void unitsQuery.refetch();
    },
  };
}
