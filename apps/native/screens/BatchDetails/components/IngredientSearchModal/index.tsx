import { GenericSearchModal } from '@/components/GenericSearchModal';
import { Ingredient } from '@/api/ingredients';
import { useIngredientCategories } from "@/screens/BatchDetails/components/IngredientSearchModal/useIngredientCategories";
import { CreateIngredientModal } from '@/screens/Ingredients/CreateIngredientModal';
import { getCategoryIcon } from "@/utils/categoryIcons";
import { useAppTheme } from "@/theme";
import { ListRow, RowContent, RowTitle, Chevron } from "@/components/ui/Surfaces";
import { Icon } from "@/components/ui/Icon";
import { AppText } from "@/components/ui/Typography";
import React, { useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { useIngredients } from '../../hooks/useIngredients';

interface IngredientSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (ingredient: Ingredient) => void;
}

export function IngredientSearchModal({
  visible,
  onClose,
  onSelect,
}: IngredientSearchModalProps) {
  const theme = useAppTheme();
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { data: ingredients = [] } = useIngredients();
  const { data: categories = [] } = useIngredientCategories();

  const handleCreateIngredient = (newIngredient: Ingredient) => {
    setShowCreateModal(false);
    onSelect(newIngredient);
    onClose();
  };

  const handleCloseCreateModal = () => {
    setShowCreateModal(false);
  };

  return (
    <>
      <GenericSearchModal
        visible={visible}
        onClose={onClose}
        searchPlaceholder="Search ingredients..."
        data={ingredients}
        keyExtractor={(i) => i.id.toString()}
        filterItem={(ingredient, query) => {
          const matchesSearch = ingredient.name
            .toLowerCase()
            .includes(query.toLowerCase());

          const matchesCategory =
            selectedCategoryId === null ||
            ingredient.categoryId === selectedCategoryId;
          return matchesSearch && matchesCategory;
        }}
        renderItem={(ingredient) => (
          <ListRow
            onPress={() => {
              onSelect(ingredient);
              onClose();
            }}
            bottomDivider
          >
            <Icon
              name={getCategoryIcon(
                categories.find((c) => c.id === ingredient.categoryId)?.name ??
                "",
              )}
              type="material"
              color={theme.colors.primary}
            />
            <RowContent>
              <RowTitle>{ingredient.name}</RowTitle>
            </RowContent>
            <Chevron color={theme.colors.muted} />
          </ListRow>
        )}
        headerContent={
          <View style={styles.headerContent}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryScroll}
            >
              {categories.map((category) => (
                <TouchableOpacity
                  key={category.id}
                  style={[
                    styles.categoryChip,
                    { backgroundColor: theme.colors.surface },
                    selectedCategoryId === category.id && { backgroundColor: theme.colors.primary },
                  ]}
                  onPress={() =>
                    setSelectedCategoryId(
                      selectedCategoryId === category.id ? null : category.id,
                    )
                  }
                  activeOpacity={0.7}
                >
                  <Icon
                    name={getCategoryIcon(category.name)}
                    type="material"
                    size={16}
                    color={
                      selectedCategoryId === category.id
                        ? theme.colors.surface
                        : theme.colors.primary
                    }
                  />
                  <AppText
                    style={[
                      styles.categoryText,
                      { color: theme.colors.primary },
                      selectedCategoryId === category.id && { color: theme.colors.surface },
                    ]}
                  >
                    {category.name}
                  </AppText>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        }
        actionButton={{
          title: "Create New",
          onPress: () => setShowCreateModal(true),
        }}
      >
        <CreateIngredientModal
          visible={showCreateModal}
          categories={categories}
          onClose={handleCloseCreateModal}
          onIngredientCreated={handleCreateIngredient}
        />
      </GenericSearchModal>
    </>
  );
}

const styles = StyleSheet.create({
  headerContent: {
    paddingBottom: 8,
  },
  categoryScroll: {
    paddingBottom: 4,
  },
  categoryFilter: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    minHeight: 44,
  },
  filterText: {
    marginLeft: 4,
    fontSize: 14,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    minHeight: 44,
  },
  selectedCategoryChip: {},
  categoryText: {
    marginLeft: 4,
    fontSize: 14,
  },
  selectedCategoryText: {},
});
