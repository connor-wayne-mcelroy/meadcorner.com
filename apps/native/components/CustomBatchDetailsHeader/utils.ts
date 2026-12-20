import { gallonsToLiters } from '@meadcorner/brewing/volumeUtils';
import { hosted, webOrigin } from '@/runtime';
export const SHARE_BASE_URL = hosted?.share ?? webOrigin + '/share/batch';

export const getBatchShareUrl = (batchId: string | number) => `${SHARE_BASE_URL}/${batchId}`;

// Utility function to create rich share messages for batches
export const createBatchShareMessage = (
  batch: {
    name: string;
    description?: string | null;
    gallons: number;
    startDate: string;
    recipeInstructions?: string | null;
    unitKey?: string | null;
    unitName?: string | null;
    unitAbbreviation?: string | null;
  },
  batchIngredients: {
    amount: number;
    unitName: string;
    ingredientName: string;
    categoryName: string;
  }[],
  batchId: string | number
) => {
  const title = batch.name;
  const description = batch.description || 'A delicious mead batch';

  // Format volume with proper unit
  const formatVolume = () => {
    if (batch.unitKey === 'liters') {
      const liters = gallonsToLiters(batch.gallons); // Convert gallons to liters
      return `${liters.toFixed(1)} ${batch.unitAbbreviation || 'L'}`;
    }
    return `${batch.gallons} ${batch.unitAbbreviation || 'gal'}`;
  };

  const volume = formatVolume();
  const startDate = new Date(batch.startDate);
  const daysSinceStart = Math.floor((Date.now() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const startDateFormatted = startDate.toLocaleDateString();
  const durationText = daysSinceStart > 0 ? ` (${daysSinceStart} days)` : '';

  // Format recipe instructions - no truncation needed
  const formatRecipeInstructions = () => {
    if (!batch.recipeInstructions) return '';

    return batch.recipeInstructions.trim();
  };

  // Format shopping list - simple bullet points
  const formatShoppingList = () => {
    if (!batchIngredients.length) return '';

    return batchIngredients
      .map(
        (ingredient) => `• ${ingredient.amount} ${ingredient.unitName} ${ingredient.ingredientName}`
      )
      .join('\n');
  };

  const recipeInstructions = formatRecipeInstructions();
  const shoppingList = formatShoppingList();

  // Build the message with conditional sections
  let message = `${title}
${description}

Batch Size: ${volume}
Started: ${startDateFormatted}${durationText}`;

  // Only add shopping list section if there are ingredients
  if (shoppingList) {
    message += `

🛒 Shopping List:
${shoppingList}`;
  }

  // Only add recipe instructions section if there are instructions
  if (recipeInstructions) {
    message += `

📝 Recipe Instructions:
${recipeInstructions}`;
  }

  // Always add the brew log link
  message += `

📖 Full Brew Log: ${getBatchShareUrl(batchId)}`;

  return message;
};
