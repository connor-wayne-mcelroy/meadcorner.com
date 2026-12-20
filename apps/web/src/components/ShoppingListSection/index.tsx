import { Typography, Box } from '@mui/material';
import type { BatchIngredient } from '../../api/batchIngredients';
import { ShoppingListSectionTable } from './ShoppingListSectionTable';

interface ShoppingListSectionProps {
  ingredients: BatchIngredient[];
  onEdit?: (ingredient: BatchIngredient) => void;
  isEditing?: boolean;
  emptyStateMessage: string;
}

export function ShoppingListSection({
  ingredients,
  onEdit,
  isEditing = false,
  emptyStateMessage,
}: ShoppingListSectionProps) {
  const hasIngredients = ingredients && ingredients.length > 0;

  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
        Shopping List
      </Typography>
      {hasIngredients ? (
        <ShoppingListSectionTable
          ingredients={ingredients}
          onEdit={onEdit}
          isEditing={isEditing}
        />
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
          {emptyStateMessage}
        </Typography>
      )}
    </Box>
  );
}

