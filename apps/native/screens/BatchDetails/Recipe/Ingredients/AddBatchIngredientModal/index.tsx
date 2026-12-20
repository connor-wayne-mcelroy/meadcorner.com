import {
  createBatchIngredientSchema,
  type CreateBatchIngredient,
} from '@/schemas/batchIngredients';
import type { Ingredient } from '@/api/ingredients';
import type { Unit } from '@/api/units';
import { IngredientSearchModal } from '@/screens/BatchDetails/components/IngredientSearchModal';
import { UnitSearchModal } from '@/screens/BatchDetails/components/UnitSearchModal';
import { useIngredients } from '@/screens/BatchDetails/hooks/useIngredients';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';

import { CreateForm } from '@/components/CreateForm';
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Modal } from 'react-native';
import { BatchIngredientForm } from '../BatchIngredientForm';
import { useAddIngredient } from './useAddIngredient';

interface AddBatchIngredientModalProps {
  visible: boolean;
  onClose: () => void;
  batchId: number;
}

const initialForm: CreateBatchIngredient = {
  ingredientId: 1,
  amount: 1,
  unitId: 1,
  notes: '',
};

export function AddBatchIngredientModal({
  visible,
  onClose,
  batchId,
}: AddBatchIngredientModalProps) {
  const methods = useForm<CreateBatchIngredient>({
    resolver: zodResolver(createBatchIngredientSchema),
    defaultValues: initialForm,
  });

  const [showIngredientModal, setShowIngredientModal] = useState(false);
  const [showUnitModal, setShowUnitModal] = useState(false);

  const { data: ingredients = [] } = useIngredients();
  const { data: units = [] } = useUnits();

  const { addIngredient } = useAddIngredient(batchId);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (visible) {
      methods.reset();
    }
  }, [visible, methods]);

  const handleSubmit = methods.handleSubmit((data) => {
    const payload = {
      ingredientId: data.ingredientId,
      amount: data.amount,
      unitId: data.unitId,
      notes: data.notes,
    };

    addIngredient.mutate(payload, {
      onSuccess: () => {
        onClose();
      },
    });
  });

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

  const isSubmitting = addIngredient.isPending;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <CreateForm
        onClose={onClose}
        actionButton={{
          title: 'Add Ingredient',
          onPress: handleSubmit,
          disabled: isSubmitting,
          loading: isSubmitting,
        }}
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
      </CreateForm>
    </Modal>
  );
}
