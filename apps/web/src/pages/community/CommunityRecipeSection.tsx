import { Divider, Box } from '@mui/material';
import type { BatchIngredient } from '../../api/batchIngredients';
import { ShoppingListSection } from '../../components/ShoppingListSection';
import { RecipeInstructionsSection } from '../../components/RecipeInstructionsSection';

interface CommunityRecipeSectionProps {
  ingredients: Array<BatchIngredient>;
  recipeInstructions?: string;
}

export function CommunityRecipeSection({ ingredients, recipeInstructions }: CommunityRecipeSectionProps) {
  return (
    <Box>
      {/* Shopping List Section */}
      <ShoppingListSection 
        ingredients={ingredients} 
        emptyStateMessage="The author published this recipe without providing ingredients. A recipe really should have ingredients, don't you think?"
      />

      <Divider sx={{ my: 2 }} />

      {/* Instructions Section */}
      <RecipeInstructionsSection 
        recipeInstructions={recipeInstructions}
        emptyStateMessage="Tsk tsk... The author published this recipe without providing instructions. How are we supposed to make this without knowing what to do?"
      />
    </Box>
  );
}

