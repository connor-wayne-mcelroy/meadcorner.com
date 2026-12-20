import { type IngredientCategory } from '@/api/ingredientCategories';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

interface CategoryFiltersProps {
  categories: IngredientCategory[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
}

export function CategoryFilters({ categories, selectedId, onSelect }: CategoryFiltersProps) {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.categories}
    >
      {[{ name: 'All', id: null }, ...categories].map(({ name, id }) => {
        const active = selectedId === id;
        return (
          <TouchableOpacity
            key={id ?? 'all'}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => onSelect(id)}
            style={[styles.option, { borderBottomColor: active ? colors.primary : 'transparent' }]}
          >
            <AppText
              style={{
                fontSize: 15,
                fontWeight: active ? '700' : '500',
                color: active ? colors.primary : colors.muted,
              }}
            >
              {name}
            </AppText>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  categories: { gap: 24 },
  option: { minHeight: 48, justifyContent: 'center', borderBottomWidth: 2 },
});
