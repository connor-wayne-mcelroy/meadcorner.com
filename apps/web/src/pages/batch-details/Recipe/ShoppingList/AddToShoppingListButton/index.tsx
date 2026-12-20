import { useState } from 'react';
import { Button } from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import type { Unit } from '../../../../../api/units';
import { CreateBatchIngredientDialog } from './CreateBatchIngredientDialog';

interface AddToShoppingListButtonProps {
  batchId: number;
  units: Unit[];
}

export function AddToShoppingListButton({
  batchId,
  units,
}: AddToShoppingListButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button
        variant="outlined"
        startIcon={<AddIcon />}
        onClick={() => setIsDialogOpen(true)}
        sx={{ mb: 2 }}
      >
        Add to Shopping List
      </Button>

      <CreateBatchIngredientDialog
        open={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        batchId={batchId}
        units={units}
      />
    </>
  );
}
