import { UpdateBatchIngredient, updateBatchIngredientSchema } from '@/schemas/batchIngredients';
import type { BatchIngredient } from '@/api/batchIngredients';
import type { Ingredient } from '@/api/ingredients';
import type { Unit } from '@/api/units';

import { IngredientSearchModal } from '@/screens/BatchDetails/components/IngredientSearchModal';
import { UnitSearchModal } from '@/screens/BatchDetails/components/UnitSearchModal';
import { useIngredients } from '@/screens/BatchDetails/hooks/useIngredients';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';

import { UpdateForm } from '@/components/UpdateForm';
import { confirmDelete } from '@/utils/alerts';
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Modal } from 'react-native';
import { BatchIngredientForm } from '../BatchIngredientForm';
import { useDeleteIngredient } from './useDeleteIngredient';
import { useUpdateIngredient } from './useUpdateIngredient';

interface UpdateBatchIngredientModalProps {
  visible: boolean;
  batchId: number;
  batchIngredient: BatchIngredient;
  onClose: () => void;
}

export function UpdateBatchIngredientModal({
  visible,
  batchId,
  batchIngredient,
  onClose,
}: UpdateBatchIngredientModalProps) {
  const methods = useForm<UpdateBatchIngredient>({
    resolver: zodResolver(updateBatchIngredientSchema),
    defaultValues: {
      ingredientId: batchIngredient.ingredientId,
      amount: batchIngredient.amount,
      unitId: batchIngredient.unitId,
      notes: batchIngredient.notes || '',
    },
  });

  const [showIngredientModal, setShowIngredientModal] = useState(false);
  const [showUnitModal, setShowUnitModal] = useState(false);

  const { data: ingredients = [] } = useIngredients();
  const { data: units = [] } = useUnits();

  const updateIngredientMutation = useUpdateIngredient(batchId, onClose);
  const deleteIngredientMutation = useDeleteIngredient(batchId, onClose);

  // Reset form when modal opens/closes or batchIngredient changes
  useEffect(() => {
    if (visible && batchIngredient) {
      methods.reset({
        ingredientId: batchIngredient.ingredientId,
        amount: batchIngredient.amount,
        unitId: batchIngredient.unitId,
        notes: batchIngredient.notes || '',
      });
    }
  }, [visible, batchIngredient, methods]);

  const handleSubmit = methods.handleSubmit((data) => {
    const payload = {
      batchIngredientId: batchIngredient.id,
      data: {
        ingredientId: data.ingredientId,
        amount: data.amount,
        unitId: data.unitId,
        notes: data.notes || null,
      },
    };

    updateIngredientMutation.mutate(payload);
  });

  const handleDelete = () => {
    confirmDelete('Ingredient', () => deleteIngredientMutation.mutate(batchIngredient.id));
  };

  const handleIngredientSelect = (ingredient: Ingredient | null) => {
    if (ingredient) {
      methods.setValue('ingredientId', ingredient.id, { shouldValidate: true, shouldDirty: true });
    }
    setShowIngredientModal(false);
  };

  const handleUnitSelect = (unit: Unit | null) => {
    if (unit) {
      methods.setValue('unitId', unit.id, { shouldValidate: true, shouldDirty: true });
    }
    setShowUnitModal(false);
  };

  const isSubmitting = updateIngredientMutation.isPending || deleteIngredientMutation.isPending;

  return (
    <Modal animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <UpdateForm
        onClose={onClose}
        actionButton={{
          title: 'Update Ingredient',
          onPress: handleSubmit,
          disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
          loading: isSubmitting,
        }}
        onDelete={handleDelete}
      >
        <FormProvider {...methods}>
          <BatchIngredientForm
            selectedIngredient={
              ingredients.find((i) => i.id === methods.watch('ingredientId')) || null
            }
            onIngredientSelect={() => setShowIngredientModal(true)}
            selectedUnit={units.find((u) => u.id === methods.watch('unitId')) || null}
            onUnitSelect={() => setShowUnitModal(true)}
            showDelete={false}
          />
        </FormProvider>

        <IngredientSearchModal
          visible={showIngredientModal}
          onClose={() => setShowIngredientModal(false)}
          onSelect={handleIngredientSelect}
        />

        <UnitSearchModal
          visible={showUnitModal}
          onClose={() => setShowUnitModal(false)}
          onSelect={handleUnitSelect}
        />
      </UpdateForm>
    </Modal>
  );
}
