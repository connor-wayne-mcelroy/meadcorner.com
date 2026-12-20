import { UpdateNutrientAddition, updateNutrientAdditionSchema } from "@/schemas/nutrientAdditions";
import type { NutrientAddition } from "@/api/nutrientAdditions";

import { IngredientFormFields } from "@/screens/BatchDetails/Journal/components/IngredientFormFields";
import { useIngredients } from "@/screens/BatchDetails/hooks/useIngredients";
import { useUnits } from "@/screens/BatchDetails/hooks/useUnits";

import { UpdateForm } from "@/components/UpdateForm";
import { confirmDelete } from "@/utils/alerts";
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { Modal } from "react-native";
import { useDeleteNutrientAddition } from "./useDeleteNutrientAddition";
import { useUpdateNutrientAddition } from "./useUpdateNutrientAddition";

interface UpdateIngredientModalProps {
  ingredientAddition: NutrientAddition;
  onClose: () => void;
}

export function UpdateIngredientModal({
  ingredientAddition,
  onClose,
}: UpdateIngredientModalProps) {

  const methods = useForm<UpdateNutrientAddition>({
    resolver: zodResolver(updateNutrientAdditionSchema),
    defaultValues: {
      ingredientId: ingredientAddition.ingredientId,
      amount: ingredientAddition.amount,
      unitId: ingredientAddition.unitId,
      note: ingredientAddition.note || "",
      date: ingredientAddition.date,
    },
  });

  const { data: ingredients = [] } = useIngredients();
  const { data: units = [] } = useUnits();

  const updateIngredientAdditionMutation = useUpdateNutrientAddition(ingredientAddition.batchId, onClose);
  const deleteIngredientAdditionMutation = useDeleteNutrientAddition(ingredientAddition.batchId, onClose);

  const handleSubmit = methods.handleSubmit((data) => {
    const payload = {
      additionId: ingredientAddition.id,
      data: {
        ingredientId: data.ingredientId,
        amount: data.amount,
        unitId: data.unitId,
        note: data.note,
        date: data.date,
      },
    };

    updateIngredientAdditionMutation.mutate(payload);
  });

  const handleDelete = () => {
    confirmDelete('Ingredient', () => deleteIngredientAdditionMutation.mutate(ingredientAddition.id));
  };

  const isSubmitting = updateIngredientAdditionMutation.isPending || deleteIngredientAdditionMutation.isPending;

  return (
    <Modal
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <UpdateForm
        onClose={onClose}
        actionButton={{
          title: "Update Ingredient",
          onPress: handleSubmit,
          disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
          loading: isSubmitting,
        }}
        onDelete={handleDelete}
      >
        <FormProvider {...methods}>
          <IngredientFormFields
            selectedIngredient={
              ingredients.find((i) => i.id === methods.watch('ingredientId')) ||
              null
            }
            selectedUnit={
              units.find((u) => u.id === methods.watch('unitId')) || null
            }
            showDelete={false}
          />
        </FormProvider>
      </UpdateForm>
    </Modal>
  );
} 