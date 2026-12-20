import { getIngredientCategories, type IngredientCategory } from '@/api/ingredientCategories';
import { getIngredients } from '@/api/ingredients';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

export function useIngredientsScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);

  const ingredientsQuery = useQuery({
    queryKey: ['ingredients'],
    queryFn: getIngredients,
  });

  const categoriesQuery = useQuery({
    queryKey: ['ingredientCategories'],
    queryFn: getIngredientCategories,
  });

  const categoryMap = useMemo(() => {
    const map: Record<number, IngredientCategory> = {};
    categoriesQuery.data?.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [categoriesQuery.data]);

  const filteredIngredients =
    ingredientsQuery.data?.filter((ingredient) => {
      const categoryName = categoryMap[ingredient.categoryId]?.name ?? '';
      const matchesSearch =
        ingredient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        categoryName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        selectedCategoryId === null || ingredient.categoryId === selectedCategoryId;
      return matchesSearch && matchesCategory;
    }) ?? [];

  return {
    searchQuery,
    setSearchQuery,
    selectedCategoryId,
    setSelectedCategoryId,
    ingredientsQuery,
    categoriesQuery,
    filteredIngredients,
    categoryMap,
  } as const;
}
