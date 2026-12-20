import { insightKeys } from '@/utils/insightQueries';
import { SectionStatus } from './SectionStatus';
import { insightsApi } from '@/api/insights';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export function FavoriteIngredientsSection() {
  const theme = useAppTheme();
  const query = useQuery({
    queryKey: insightKeys.ingredients,
    queryFn: insightsApi.getIngredientUsage,
    meta: { silentErrors: true },
  });
  const ingredientUsage = query.data;

  return (
    <View style={styles.section}>
      <AppText style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Your Favorite Ingredients
      </AppText>

      <SectionStatus query={query} />

      {ingredientUsage?.topIngredients && ingredientUsage.topIngredients.length > 0 && (
        <View style={[styles.ingredientsContainer, { borderColor: theme.colors.divider }]}>
          {/* Header Row */}
          <View style={[styles.headerRow, { borderBottomColor: theme.colors.divider }]}>
            <AppText style={[styles.headerText, { color: theme.colors.muted, flex: 2 }]}>
              Ingredient
            </AppText>
            <AppText
              style={[
                styles.headerText,
                { color: theme.colors.muted, flex: 1, textAlign: 'center' },
              ]}
            >
              Unit
            </AppText>
            <AppText
              style={[
                styles.headerText,
                { color: theme.colors.muted, flex: 1, textAlign: 'center' },
              ]}
            >
              Total
            </AppText>
            <AppText
              style={[
                styles.headerText,
                { color: theme.colors.muted, flex: 1, textAlign: 'center' },
              ]}
            >
              Average
            </AppText>
          </View>

          {ingredientUsage.topIngredients.slice(0, 10).map((ingredient, index) => (
            <View
              key={index}
              style={[styles.ingredientRow, { borderBottomColor: theme.colors.divider }]}
            >
              <AppText style={[styles.ingredientName, { color: theme.colors.text }]}>
                {ingredient.name}
              </AppText>
              <AppText style={[styles.ingredientUnit, { color: theme.colors.muted }]}>
                {ingredient.unit}
              </AppText>
              <AppText style={[styles.ingredientAmount, { color: theme.colors.muted }]}>
                {ingredient.totalAmount.toLocaleString()}
              </AppText>
              <AppText style={[styles.ingredientAmount, { color: theme.colors.muted }]}>
                {ingredient.averageAmount.toFixed(1)}
              </AppText>
            </View>
          ))}
        </View>
      )}

      {ingredientUsage?.topIngredients && ingredientUsage.topIngredients.length === 0 && (
        <View style={styles.emptyContainer}>
          <AppText style={[styles.emptyText, { color: theme.colors.muted }]}>
            No ingredients found
          </AppText>
          <AppText style={[styles.emptySubtext, { color: theme.colors.muted }]}>
            Start adding ingredients to your batches to see them here
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 20,
  },
  ingredientsContainer: { paddingVertical: 14, borderBottomWidth: 1 },
  headerRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    marginBottom: 8,
  },
  headerText: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  ingredientName: {
    fontSize: 16,
    fontWeight: '500',
    flex: 2,
  },
  ingredientUnit: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
    textAlign: 'center',
  },
  ingredientAmount: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
});
