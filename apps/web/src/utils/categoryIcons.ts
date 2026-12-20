import { Icons } from '../components/Icons';

const categoryIcons: Record<string, typeof Icons.fruit> = {
  'fruit': Icons.fruit,
  'herb': Icons.herb,
  'honey': Icons.honey,
  'nutrient': Icons.nutrient,
  'spice': Icons.spice,
  'yeast': Icons.yeast,
  'other': Icons.other,
};

/**
 * Gets the icon component for a given category name.
 * Normalizes the category name to lowercase and returns the matching icon,
 * or the 'other' icon if no match is found.
 */
export function getCategoryIcon(categoryName: string): typeof Icons.fruit {
  const normalizedName = categoryName.toLowerCase();
  return categoryIcons[normalizedName] || categoryIcons['other'];
}

