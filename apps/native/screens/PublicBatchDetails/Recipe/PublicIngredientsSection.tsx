import { getCategoryIcon } from '@/utils/categoryIcons';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { usePublicBatch } from '@/hooks/usePublicBatch';
import { usePublicBatchId } from '../hooks/usePublicBatchId';

export function PublicIngredientsSection() {
  const theme = useAppTheme();
  const publicBatchId = usePublicBatchId();
  const { data: publicBatch } = usePublicBatch(publicBatchId);

  const ingredients = publicBatch?.batchIngredients || [];

  return (
    <View style={styles.container}>
      {ingredients.length === 0 ? (
        <View style={styles.emptyState}>
          <Icon name="science" type="material" size={48} color={theme.colors.muted} />
          <AppText style={[styles.emptyText, { color: theme.colors.muted }]}>
            No ingredients listed for this recipe.
          </AppText>
        </View>
      ) : (
        ingredients.map((ingredient, index) => (
          <View
            key={ingredient.id}
            style={[
              styles.ingredientItem,
              index < ingredients.length - 1 && [styles.borderBottom, { borderBottomColor: theme.colors.divider }]
            ]}
          >
            <Icon
              name={getCategoryIcon(ingredient.categoryName)}
              type="material"
              color={theme.colors.primary}
              size={20}
              style={styles.icon}
            />
            <View style={styles.ingredientDetails}>
              <AppText style={[styles.ingredientName, { color: theme.colors.text }]}>{ingredient.ingredientName}</AppText>
              <AppText style={[styles.ingredientAmount, { color: theme.colors.muted }]}>
                {ingredient.amount} {ingredient.unitName}
              </AppText>
              {ingredient.notes && (
                <AppText style={[styles.ingredientNotes, { color: theme.colors.muted }]}>{ingredient.notes}</AppText>
              )}
            </View>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
  ingredientItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  borderBottom: {
    borderBottomWidth: 1,
  },
  icon: {
    marginRight: 12,
    marginTop: 2,
  },
  ingredientDetails: {
    flex: 1,
  },
  ingredientName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  ingredientAmount: {
    fontSize: 14,
    lineHeight: 20,
  },
  ingredientNotes: {
    fontSize: 14,
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 20,
  },
});

