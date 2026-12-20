import { Box, Paper } from '@mui/material';
import type { BatchIngredient } from '../../api/batchIngredients';
import { ShoppingListSection } from '../../components/ShoppingListSection';
import { RecipeInstructionsSection } from '../../components/RecipeInstructionsSection';

interface RecipeSectionProps {
  ingredients: Array<BatchIngredient>;
  recipeInstructions?: string;
}

export function RecipeSection({ ingredients, recipeInstructions }: RecipeSectionProps) {
  return (
    <Box>
      {/* Shopping List Section */}
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <ShoppingListSection
          ingredients={ingredients}
          emptyStateMessage="No ingredients provided for this batch yet."
        />
      </Paper>

      {/* Instructions Section */}
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <RecipeInstructionsSection
          recipeInstructions={recipeInstructions}
          emptyStateMessage="No instructions provided for this batch yet."
        />
      </Paper>
    </Box>
  );
} 