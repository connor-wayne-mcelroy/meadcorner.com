import { CreateForm } from "@/components/CreateForm";
import { createNutrientAdditionSchema, type CreateNutrientAddition } from "@/schemas/nutrientAdditions";
import { IngredientFormFields } from "@/screens/BatchDetails/Journal/components/IngredientFormFields";
import { useIngredients } from "@/screens/BatchDetails/hooks/useIngredients";
import { useUnits } from "@/screens/BatchDetails/hooks/useUnits";

import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { useCreateNutrientAddition } from "./useCreateNutrientAddition";

interface CreateIngredientFormProps {
  batchId: number;
  onClose: () => void;
}

export function CreateIngredientForm({
  batchId,
  onClose,
}: CreateIngredientFormProps) {

  const methods = useForm<CreateNutrientAddition>({
    resolver: zodResolver(createNutrientAdditionSchema),
    defaultValues: {
      amount: 1,
      date: new Date().toISOString(),
      note: '',
    },
    mode: "onChange",
  });

  const { data: ingredients = [] } = useIngredients();
  const { data: units = [] } = useUnits();

  const createIngredientAdditionMutation = useCreateNutrientAddition(batchId, onClose);

  const handleSubmit = methods.handleSubmit((data) => {
    const payload = {
      ingredientId: data.ingredientId,
      amount: data.amount,
      unitId: data.unitId,
      note: data.note,
      date: data.date,
    };

    createIngredientAdditionMutation.mutate(payload);
  });

  const handleClose = () => {
    onClose();
  };

  const isSubmitting = createIngredientAdditionMutation.isPending;

  return (
    <CreateForm
      onClose={handleClose}
      actionButton={{
        title: "Add Ingredient",
        onPress: handleSubmit,
        disabled: isSubmitting || !methods.formState.isDirty || !methods.watch('ingredientId') || !methods.watch('unitId'),
        loading: isSubmitting,
      }}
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
    </CreateForm>
  );
} 