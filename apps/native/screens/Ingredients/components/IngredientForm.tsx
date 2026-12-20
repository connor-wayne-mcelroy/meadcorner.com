import { Icons } from "@/components/Icons";
import { type IngredientCategory } from "@/api/ingredientCategories";
import { getCategoryIcon } from "@/utils/categoryIcons";
import { useAppTheme } from "@/theme";
import { FormField } from "@/components/ui/Fields";
import { AppText } from "@/components/ui/Typography";
import { ActionButton } from "@/components/ui/Actions";
import { Icon } from "@/components/ui/Icon";
import React, { useState } from "react";
import { Controller, useFormContext } from 'react-hook-form';
import { StyleSheet, View } from "react-native";
import { CategorySearchModal } from "./CategorySearchModal";

interface IngredientFormProps {
  isPending: boolean;
  categories?: IngredientCategory[];
  selectedCategory?: IngredientCategory | null;
  onCategorySelect?: (category: IngredientCategory) => void;
}

export function IngredientForm({
  isPending,
  categories = [],
  selectedCategory,
  onCategorySelect,
}: IngredientFormProps) {
  const theme = useAppTheme();
  const [showCategorySearch, setShowCategorySearch] = useState(false);
  const methods = useFormContext();

  const handleCategorySelect = (category: IngredientCategory) => {
    methods.setValue('categoryId', category.id, { shouldDirty: true });
    onCategorySelect?.(category);
  };

  return (
    <>
      <View style={styles.content}>
        <Controller
          name="name"
          control={methods.control}
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <FormField
              placeholder="Name"
              value={value}
              onChangeText={onChange}
              leftIcon={{
                type: "material-community",
                name: Icons.ingredients,
                color: theme.colors.primary,
              }}
              maxLength={255}
              error={error?.message}
              disabled={isPending}
              style={{ color: theme.colors.muted }}
            />
          )}
        />

        <View style={styles.categorySection}>
          <AppText style={[styles.sectionTitle, { color: theme.colors.muted }]}>Category</AppText>
          <ActionButton
            title={selectedCategory?.name ?? "Select Category"}
            onPress={() => setShowCategorySearch(true)}
            variant="outline"
            buttonStyle={{ backgroundColor: theme.colors.surface }}
            icon={
              <Icon
                name={
                  selectedCategory
                    ? getCategoryIcon(selectedCategory.name)
                    : "category"
                }
                type="material"
                size={20}
                color={theme.colors.primary}
                style={styles.buttonIcon}
              />
            }
            disabled={isPending}
          />
        </View>

        <Controller
          name="description"
          control={methods.control}
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <FormField
              placeholder="Description (optional)"
              value={value || ""}
              onChangeText={onChange}
              leftIcon={{
                type: "material",
                name: "description",
                color: theme.colors.primary,
              }}
              multiline
              numberOfLines={3}
              maxLength={5000}
              error={error?.message}
              disabled={isPending}
              style={{ color: theme.colors.muted }}
            />
          )}
        />
      </View>

      <CategorySearchModal
        visible={showCategorySearch}
        onClose={() => setShowCategorySearch(false)}
        onSelect={handleCategorySelect}
        categories={categories}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
  },
  categorySection: {
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    marginBottom: 8,
  },
  buttonIcon: {
    marginRight: 8,
  },
  selectorButton: {
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  selectorButtonTitle: {
    fontSize: 16,
  },
}); 