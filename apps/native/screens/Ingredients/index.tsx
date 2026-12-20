import { PageHeader } from '@/components/ui/PageHeader';
import { CategoryFilters } from '@/screens/Ingredients/CategoryFilters';
import { IngredientItem } from '@/screens/Ingredients/IngredientItem/index';
import { CreateIngredientButton } from '@/screens/Ingredients/CreateIngredientButton';
import { useIngredientsScreen } from '@/screens/Ingredients/useIngredientsScreen';
import { useAppTheme } from '@/theme';
import { SearchField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

export function IngredientsScreen() {
  const theme = useAppTheme();
  const state = useIngredientsScreen();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <PageHeader title="Ingredients">
        <CreateIngredientButton categories={state.categoriesQuery.data ?? []} />
      </PageHeader>
      <View style={[styles.header, { borderColor: theme.colors.divider }]}>
        <SearchField
          placeholder="Search ingredients"
          onChangeText={state.setSearchQuery}
          value={state.searchQuery}
          frameStyle={{ borderColor: theme.colors.divider }}
        />
        <CategoryFilters
          categories={state.categoriesQuery.data ?? []}
          selectedId={state.selectedCategoryId}
          onSelect={state.setSelectedCategoryId}
        />
      </View>

      <FlatList
        keyboardShouldPersistTaps="handled"
        data={state.filteredIngredients}
        style={{ backgroundColor: theme.colors.background }}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <IngredientItem
            ingredient={item}
            categoryMap={state.categoryMap}
            categories={state.categoriesQuery.data ?? []}
          />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="science" type="material" size={48} color={theme.colors.muted} />
            <AppText style={styles.emptyText}>No ingredients found</AppText>
            <AppText style={styles.emptySubtext}>
              Try adjusting your search or category filter
            </AppText>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: { marginHorizontal: 20, gap: 6, borderBottomWidth: 1 },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '500',
    marginTop: 16,
  },
  emptySubtext: {
    marginTop: 8,
    textAlign: 'center',
  },
});
