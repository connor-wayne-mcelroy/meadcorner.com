import { GenericSearchModal } from "@/components/GenericSearchModal";
import { type IngredientCategory } from "@/api/ingredientCategories";
import { getCategoryIcon } from "@/utils/categoryIcons";
import { useAppTheme } from "@/theme";
import { ListRow, RowContent, RowTitle, Chevron } from "@/components/ui/Surfaces";
import { Icon } from "@/components/ui/Icon";
import React from "react";

interface CategorySearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (category: IngredientCategory) => void;
  categories: IngredientCategory[];
}

export function CategorySearchModal({
  visible,
  onClose,
  onSelect,
  categories,
}: CategorySearchModalProps) {
  const theme = useAppTheme();
  
  return (
    <GenericSearchModal
      visible={visible}
      onClose={onClose}
      searchPlaceholder="Search categories..."
      data={categories}
      keyExtractor={(c) => c.id.toString()}
      filterItem={(category, query) =>
        category.name.toLowerCase().includes(query.toLowerCase())
      }
      renderItem={(category) => (
        <ListRow
          onPress={() => {
            onSelect(category);
            onClose();
          }}
          bottomDivider
        >
          <Icon
            name={getCategoryIcon(category.name)}
            type="material"
            color={theme.colors.primary}
          />
          <RowContent>
            <RowTitle>{category.name}</RowTitle>
          </RowContent>
          <Chevron color={theme.colors.muted} />
        </ListRow>
      )}
    />
  );
} 