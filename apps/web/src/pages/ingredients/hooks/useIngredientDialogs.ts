import { useState } from 'react';

export function useIngredientDialogs() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteCategoryId, setDeleteCategoryId] = useState<number | null>(null);

  const openIngredientDialog = () => setIsDialogOpen(true);
  const closeIngredientDialog = () => {
    setIsDialogOpen(false);
    setEditingId(null);
  };

  const openCategoryDialog = () => setIsCategoryDialogOpen(true);
  const closeCategoryDialog = () => {
    setIsCategoryDialogOpen(false);
    setEditingCategoryId(null);
  };

  return {
    isDialogOpen,
    isCategoryDialogOpen,
    editingId,
    setEditingId,
    editingCategoryId,
    setEditingCategoryId,
    deleteId,
    setDeleteId,
    deleteCategoryId,
    setDeleteCategoryId,
    openIngredientDialog,
    closeIngredientDialog,
    openCategoryDialog,
    closeCategoryDialog,
  };
}
