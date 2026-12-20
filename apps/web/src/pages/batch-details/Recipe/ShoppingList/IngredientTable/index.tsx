import { useState } from 'react';
import type { Unit } from '../../../../../api/units';
import type { BatchIngredient } from '../../../../../api/batchIngredients';
import { useGetBatchIngredients } from './useGetBatchIngredients';
import { UpdateBatchIngredientDialog } from './UpdateBatchIngredientDialog';
import { ShoppingListSection } from '../../../../../components/ShoppingListSection';

interface IngredientTableProps {
  batchId: number;
  units: Unit[];
}

export function IngredientTable({
  batchId,
  units
}: IngredientTableProps) {
  const [editingIngredient, setEditingIngredient] = useState<BatchIngredient | null>(null);

  const handleEditIngredient = (ingredient: BatchIngredient) => {
    setEditingIngredient(ingredient);
  };

  const handleCloseDialog = () => {
    setEditingIngredient(null);
  };

  const { data: batchIngredients = [] } = useGetBatchIngredients(batchId);

  return (
    <>
      <ShoppingListSection
        ingredients={batchIngredients}
        onEdit={handleEditIngredient}
        emptyStateMessage="Add your recipe ingredients here to plan ahead and share your recipe! Make sure to log the actual ingredients you use as you brew in the Journal tab."
      />

      {editingIngredient && (
        <UpdateBatchIngredientDialog
          open={!!editingIngredient}
          onClose={handleCloseDialog}
          batchId={batchId}
          units={units}
          batchIngredient={editingIngredient}
        />
      )}
    </>
  );
} 
