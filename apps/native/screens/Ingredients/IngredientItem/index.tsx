import { type IngredientCategory } from '@/api/ingredientCategories';
import { Ingredient } from '@/api/ingredients';
import { getCategoryIcon } from '@/utils/categoryIcons';
import { useAppTheme } from '@/theme';
import { ListRow, RowContent, RowTitle } from '@/components/ui/Surfaces';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { UpdateIngredientModal } from '../UpdateIngredientModal';

interface IngredientItemProps {
  ingredient: Ingredient;
  categoryMap: Record<number, IngredientCategory>;
  categories: IngredientCategory[];
}

export function IngredientItem({ ingredient, categoryMap, categories }: IngredientItemProps) {
  const theme = useAppTheme();
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  const handleEdit = () => {
    setShowUpdateModal(true);
  };

  const handleCloseUpdateModal = () => {
    setShowUpdateModal(false);
  };

  return (
    <>
      <ListRow style={[styles.listItem, { borderColor: theme.colors.divider }]}>
        <Icon
          name={getCategoryIcon(categoryMap[ingredient.categoryId]?.name ?? '')}
          type="material"
          color={theme.colors.primary}
        />
        <RowContent style={styles.itemContent}>
          <View style={styles.itemHeader}>
            <RowTitle style={[styles.itemTitle, { color: theme.colors.text }]}>
              {ingredient.name}
            </RowTitle>
            {!ingredient.userId && (
              <View
                style={[styles.canonicalBadge, { backgroundColor: theme.colors.success + '1A' }]}
              >
                <AppText style={[styles.canonicalText, { color: theme.colors.success }]}>
                  Canonical
                </AppText>
              </View>
            )}
          </View>
          {ingredient.description && (
            <AppText style={[styles.itemDescription, { color: theme.colors.muted }]}>
              {ingredient.description}
            </AppText>
          )}
        </RowContent>
        {!!ingredient.userId && (
          <View style={styles.itemActions}>
            <ActionButton
              icon={<Icon name="edit" type="material" size={20} color={theme.colors.primary} />}
              variant="clear"
              accessibilityLabel={`Edit ${ingredient.name}`}
              onPress={handleEdit}
            />
          </View>
        )}
      </ListRow>

      <UpdateIngredientModal
        visible={showUpdateModal}
        ingredient={ingredient}
        categories={categories}
        onClose={handleCloseUpdateModal}
      />
    </>
  );
}

const styles = StyleSheet.create({
  listItem: { paddingHorizontal: 0, paddingVertical: 14, borderBottomWidth: 1 },
  itemContent: {
    marginLeft: 0,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  itemTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.4,
    flex: 1,
  },
  canonicalBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
    marginLeft: 8,
  },
  canonicalText: {
    fontSize: 12,
    fontWeight: '500',
  },
  itemDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  itemActions: {
    flexDirection: 'row',
  },
});
