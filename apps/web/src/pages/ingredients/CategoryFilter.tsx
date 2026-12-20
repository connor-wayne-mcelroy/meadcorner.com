import { Box, Chip } from '@mui/material';
import AppsIcon from '@mui/icons-material/Apps';
import { getCategoryIcon } from '../../utils/categoryIcons';
import type { IngredientCategory } from '../../api/ingredientCategories';
import type { Ingredient } from '../../api/ingredients';

interface CategoryFilterProps {
  categories: IngredientCategory[];
  ingredients: Ingredient[];
  selectedCategoryId: number | null;
  onCategorySelect: (categoryId: number | null) => void;
}

export function CategoryFilter({ categories, ingredients, selectedCategoryId, onCategorySelect }: CategoryFilterProps) {

  const getCategoryCount = (categoryId: number | null) => {
    if (categoryId === null) {
      return ingredients.length;
    }
    return ingredients.filter(ingredient => ingredient.categoryId === categoryId).length;
  };

  return (
    <Box sx={{ mb: 3 }}>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Chip
          icon={<AppsIcon />}
          label={`All (${getCategoryCount(null)})`}
          onClick={() => onCategorySelect(null)}
          color={selectedCategoryId === null ? 'primary' : 'default'}
          variant={selectedCategoryId === null ? 'filled' : 'outlined'}
          clickable
        />
        {categories.map((category) => {
          const IconComponent = getCategoryIcon(category.name);
          const count = getCategoryCount(category.id);
          return (
            <Chip
              key={category.id}
              icon={<IconComponent />}
              label={`${category.name} (${count})`}
              onClick={() => onCategorySelect(category.id)}
              color={selectedCategoryId === category.id ? 'primary' : 'default'}
              variant={selectedCategoryId === category.id ? 'filled' : 'outlined'}
              clickable
            />
          );
        })}
      </Box>
    </Box>
  );
} 