import { Box } from '@mui/material';
import { Header } from './Header';
import { ShoppingList } from './ShoppingList';
import { Instructions } from './Instructions';
import type { MeadBatch } from '../../../api/batches';
import type { Unit } from '../../../api/units';

interface RecipeProps {
  batch: MeadBatch;
  units: Unit[];
}

export function Recipe({ batch, units }: RecipeProps) {
  return (
    <Box sx={{ p: 3 }}>
      <Header batch={batch} />

      <ShoppingList batchId={batch.id} units={units} />

      <Instructions batch={batch} />
    </Box>
  );
}
