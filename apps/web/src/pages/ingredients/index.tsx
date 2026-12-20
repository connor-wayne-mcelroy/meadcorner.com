import { useState } from 'react';
import { Box, Typography, Container } from '@mui/material';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { IngredientHeader } from './IngredientHeader';
import { IngredientDialog } from './IngredientDialog';
import { IngredientTable } from './IngredientTable';
import { CategoryFilter } from './CategoryFilter';
import { useIngredients } from './hooks/useIngredients';
import { useIngredientCategories } from './hooks/useIngredientCategories';
import { useIngredientDialogs } from './hooks/useIngredientDialogs';
import { useErrorSnackbar } from '../../hooks/useErrorSnackbar';
import type { CreateIngredient, UpdateIngredient } from '../../schemas/ingredients';
import type { Ingredient } from '../../api/ingredients';
import { useCreateIngredient, useDeleteIngredient, useUpdateIngredient } from './hooks';

export function Ingredients() {
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const { showError, ErrorSnackbar } = useErrorSnackbar();

  const {
    isDialogOpen,
    editingId,
    setEditingId,
    deleteId,
    setDeleteId,
    openIngredientDialog,
    closeIngredientDialog,
  } = useIngredientDialogs();

  const {
    data: ingredients,
    isLoading: isLoadingIngredients,
    error: ingredientsError,
  } = useIngredients();
  const { data: categories, isLoading: isLoadingCategories } = useIngredientCategories();

  const { mutate: createIngredient, isPending: isCreatingIngredient } = useCreateIngredient();
  const { mutate: updateIngredient, isPending: isUpdatingIngredient } = useUpdateIngredient();
  const { mutate: deleteIngredient, isPending: isDeletingIngredient } = useDeleteIngredient();

  const handleSubmit = (data: CreateIngredient | UpdateIngredient) => {
    if (editingId) {
      updateIngredient({ id: editingId, data: data as UpdateIngredient });
    } else {
      createIngredient(data as CreateIngredient);
    }
    handleCloseDialog();
  };

  const handleEdit = (ingredient: Ingredient) => {
    // Prevent editing canonical ingredients
    if (!ingredient.userId) {
      return;
    }

    setEditingId(ingredient.id);
    openIngredientDialog();
  };

  const handleCloseDialog = () => {
    closeIngredientDialog();
    setEditingId(null);
  };

  if (isLoadingIngredients || isLoadingCategories)
    return (
      <Container maxWidth="lg" sx={{ mt: 2 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
          <Typography>Loading...</Typography>
        </Box>
      </Container>
    );

  if (ingredientsError) {
    console.error('Failed to load ingredients:', ingredientsError);
    return (
      <Container maxWidth="lg" sx={{ mt: 2 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
          <Typography color="error">
            Failed to load ingredients. Please try refreshing the page.
          </Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 2 }}>
      <IngredientHeader onAddIngredient={openIngredientDialog} />

      {/* Combined Ingredients Section */}
      <Box sx={{ mb: 4 }}>
        <CategoryFilter
          categories={categories || []}
          ingredients={ingredients || []}
          selectedCategoryId={selectedCategoryId}
          onCategorySelect={setSelectedCategoryId}
        />
        <IngredientTable
          ingredients={(ingredients || [])
            .filter(
              (ingredient) =>
                selectedCategoryId === null || ingredient.categoryId === selectedCategoryId
            )
            .sort((a, b) => a.name.localeCompare(b.name))}
          categories={categories}
          onEdit={handleEdit}
        />
      </Box>

      {/* Dialogs */}
      <IngredientDialog
        open={isDialogOpen}
        onClose={handleCloseDialog}
        onSubmit={handleSubmit}
        onDelete={setDeleteId}
        categories={categories}
        isEditing={!!editingId}
        isCanonical={editingId ? !ingredients?.find((i) => i.id === editingId)?.userId : false}
        isSubmitting={isCreatingIngredient || isUpdatingIngredient}
        isDeleting={isDeletingIngredient}
        ingredient={editingId ? ingredients?.find((i) => i.id === editingId) : undefined}
      />

      {/* Delete Confirmations */}
      <ConfirmDialog
        open={deleteId !== null}
        title="Delete Ingredient"
        description="Are you sure you want to delete this ingredient?"
        onClose={() => setDeleteId(null)}
        onConfirm={() =>
          deleteId !== null &&
          deleteIngredient(deleteId, {
            onSuccess: () => setDeleteId(null),
            onError: (err) => {
              setDeleteId(null);
              showError(err instanceof Error ? err.message : 'Failed to delete ingredient');
            },
          })
        }
        isSubmitting={isDeletingIngredient}
      />

      {ErrorSnackbar}
    </Container>
  );
}
