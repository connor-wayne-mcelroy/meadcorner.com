import { UpdateForm } from "@/components/UpdateForm";
import { type IngredientCategory } from "@/api/ingredientCategories";
import type { UpdateIngredient } from "@/schemas/ingredients";
import { updateIngredientSchema } from "@/schemas/ingredients";
import type { Ingredient } from "@/api/ingredients";
import { confirmDelete } from "@/utils/alerts";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { Modal } from "react-native";
import { IngredientForm } from "../components/IngredientForm";
import { useDeleteIngredient } from "./useDeleteIngredient";
import { useUpdateIngredient } from "./useUpdateIngredient";

interface UpdateIngredientModalProps {
  visible: boolean;
  ingredient: Ingredient;
  categories: IngredientCategory[];
  onClose: () => void;
}

export function UpdateIngredientModal({
  visible,
  ingredient,
  categories,
  onClose,
}: UpdateIngredientModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<IngredientCategory | null>(null);

  const methods = useForm<UpdateIngredient>({
    defaultValues: {
      name: ingredient.name,
      categoryId: ingredient.categoryId,
      description: ingredient.description || '',
    },
    resolver: zodResolver(updateIngredientSchema),
    mode: 'onChange',
  });

  const updateIngredientMutation = useUpdateIngredient(onClose);
  const deleteIngredientMutation = useDeleteIngredient(onClose);

  // Reset form when modal opens/closes or ingredient changes
  useEffect(() => {
    if (visible && ingredient) {
      const category = categories.find(c => c.id === ingredient.categoryId);
      setSelectedCategory(category || null);
      methods.reset({
        name: ingredient.name,
        categoryId: ingredient.categoryId,
        description: ingredient.description || '',
      });
    }
  }, [visible, ingredient, categories, methods]);

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    if (!selectedCategory) {
      return;
    }

    const payload = {
      form: {
        ...data,
        categoryId: selectedCategory.id,
      },
      ingredientId: ingredient.id,
    };

    updateIngredientMutation.mutate(payload);
  };

  const handleDelete = () => {
    confirmDelete('Ingredient', () => deleteIngredientMutation.mutate(ingredient.id));
  };

  const isSubmitting = updateIngredientMutation.isPending;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <UpdateForm
        onClose={onClose}
        actionButton={{
          title: "Update Ingredient",
          onPress: methods.handleSubmit(onSubmit),
          disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty || !selectedCategory,
          loading: isSubmitting,
        }}
        onDelete={handleDelete}
      >
        <FormProvider {...methods}>
          <IngredientForm
            isPending={isSubmitting}
            categories={categories}
            selectedCategory={selectedCategory}
            onCategorySelect={setSelectedCategory}
          />
        </FormProvider>
      </UpdateForm>
    </Modal>
  );
} 