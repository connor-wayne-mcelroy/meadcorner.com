import { Box } from '@mui/material';

import { IngredientTable } from './IngredientTable';
import { AddToShoppingListButton } from './AddToShoppingListButton';
import type { Unit } from '../../../../api/units';

interface ShoppingListProps {
  batchId: number;
  units: Unit[];
}

export function ShoppingList({ batchId, units }: ShoppingListProps) {
  return (
    <Box>
      <IngredientTable
        batchId={batchId}
        units={units}
      />

      <AddToShoppingListButton
        batchId={batchId}
        units={units}
      />
    </Box>
  );
}
