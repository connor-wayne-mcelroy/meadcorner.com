import { CreateForm } from '@/components/CreateForm';
import { type IngredientCategory } from '@/api/ingredientCategories';
import type { CreateIngredient } from '@/schemas/ingredients';
import { createIngredientSchema, ingredientDefaults } from '@/schemas/ingredients';
import type { Ingredient } from '@/api/ingredients';
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Modal } from 'react-native';
import { IngredientForm } from '../components/IngredientForm';
import { useCreateIngredient } from './useCreateIngredient';

interface CreateIngredientModalProps {
  visible: boolean;
  categories: IngredientCategory[];
  onClose: () => void;
  onIngredientCreated?: (ingredient: Ingredient) => void;
}

export function CreateIngredientModal({
  visible,
  categories,
  onClose,
  onIngredientCreated,
}: CreateIngredientModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<IngredientCategory | null>(null);

  const methods = useForm<CreateIngredient>({
    defaultValues: ingredientDefaults,
    resolver: zodResolver(createIngredientSchema),
    mode: 'onChange',
  });

  const createIngredientMutation = useCreateIngredient((ingredient) => {
    onIngredientCreated?.(ingredient);
    handleClose();
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    if (!selectedCategory) {
      return;
    }

    const payload = {
      ...data,
      categoryId: selectedCategory.id,
    };

    createIngredientMutation.mutate(payload);
  };

  const handleClose = () => {
    methods.reset();
    setSelectedCategory(null);
    onClose();
  };

  const isSubmitting = createIngredientMutation.isPending;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={handleClose}
    >
      <CreateForm
        onClose={handleClose}
        actionButton={{
          title: 'Create Ingredient',
          onPress: methods.handleSubmit(onSubmit),
          disabled:
            isSubmitting ||
            !methods.formState.isValid ||
            !methods.formState.isDirty ||
            !selectedCategory,
          loading: isSubmitting,
        }}
      >
        <FormProvider {...methods}>
          <IngredientForm
            isPending={isSubmitting}
            categories={categories}
            selectedCategory={selectedCategory}
            onCategorySelect={setSelectedCategory}
          />
        </FormProvider>
      </CreateForm>
    </Modal>
  );
}
