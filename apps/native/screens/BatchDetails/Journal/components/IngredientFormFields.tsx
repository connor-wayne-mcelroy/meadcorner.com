import { DatePicker } from '@/components/DatePicker';
import { NumberInput } from '@/components/NumberInput';
import type { Ingredient } from '@/api/ingredients';
import type { CreateNutrientAddition } from '@/schemas/nutrientAdditions';
import type { Unit } from '@/api/units';
import { IngredientSearchModal } from '@/screens/BatchDetails/components/IngredientSearchModal';
import { UnitSearchModal } from '@/screens/BatchDetails/components/UnitSearchModal';
import { useAppTheme } from '@/theme';
import { ActionButton } from '@/components/ui/Actions';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { FormField } from '@/components/ui/Fields';
import React, { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

interface IngredientFormFieldsProps {
  selectedIngredient: Ingredient | null;
  selectedUnit: Unit | null;
  showDelete?: boolean;
  onDelete?: () => void;
}

export function IngredientFormFields({
  selectedIngredient,
  selectedUnit,
  showDelete = false,
  onDelete,
}: IngredientFormFieldsProps) {
  const theme = useAppTheme();
  const { control, setValue } = useFormContext<CreateNutrientAddition>();

  const [showIngredientModal, setShowIngredientModal] = useState(false);
  const [showUnitModal, setShowUnitModal] = useState(false);

  const handleIngredientSelect = (ingredient: Ingredient | null) => {
    if (ingredient) {
      setValue('ingredientId', ingredient.id, { shouldDirty: true, shouldValidate: true });
    }
    setShowIngredientModal(false);
  };

  const handleUnitSelect = (unit: Unit | null) => {
    if (unit) {
      setValue('unitId', unit.id, { shouldDirty: true, shouldValidate: true });
    }
    setShowUnitModal(false);
  };

  return (
    <View>
      <View style={styles.content}>
        <ActionButton
          title={selectedIngredient?.name ?? 'Select Ingredient'}
          onPress={() => setShowIngredientModal(true)}
          variant="outline"
          buttonStyle={{ backgroundColor: theme.colors.surface }}
          icon={
            <Icon
              name="cookie"
              type="material"
              size={20}
              color={theme.colors.primary}
              style={styles.buttonIcon}
            />
          }
        />

        <View style={styles.unitSection}>
          <ActionButton
            title={selectedUnit?.name ?? 'Select Unit'}
            onPress={() => setShowUnitModal(true)}
            variant="outline"
            buttonStyle={{ backgroundColor: theme.colors.surface }}
            icon={
              <Icon
                name="straighten"
                type="material"
                size={20}
                color={theme.colors.primary}
                style={styles.buttonIcon}
              />
            }
          />
        </View>

        <View style={styles.amountSection}>
          <Controller
            name="amount"
            control={control}
            render={({ field: { onChange, value }, fieldState: { error } }) => (
              <NumberInput
                label="Amount"
                value={value}
                onChange={onChange}
                error={error?.message}
              />
            )}
          />
        </View>

        <View style={styles.amountSection}>
          <Controller
            name="date"
            control={control}
            render={({ field: { onChange, value } }) => (
              <DatePicker
                value={value || ''}
                onChange={onChange}
                label="Date"
              />
            )}
          />
        </View>

        <View style={styles.amountSection}>
          <AppText style={[styles.sectionTitle, { color: theme.colors.muted }]}>Note (Optional)</AppText>
          <Controller
            name="note"
            control={control}
            render={({ field: { onChange, value }, fieldState: { error } }) => (
              <FormField
                placeholder="Add a note about this addition"
                value={value || ""}
                onChangeText={onChange}
                multiline
                numberOfLines={3}
                leftIcon={{ type: 'material', name: 'note', color: theme.colors.primary }}
                containerStyle={styles.amountInput}
                maxLength={10000}
                error={error?.message}
                style={{ color: theme.colors.muted }}
              />
            )}
          />
        </View>

        {showDelete && onDelete && (
          <ActionButton
            title="Delete Nutrient"
            onPress={onDelete}
            variant="outline"
            buttonStyle={[styles.deleteButton, { borderColor: theme.colors.error }]}
            titleStyle={[styles.deleteButtonText, { color: theme.colors.error }]}
          />
        )}
      </View>

      {
        showIngredientModal && (
          <IngredientSearchModal
            visible={showIngredientModal}
            onClose={() => setShowIngredientModal(false)}
            onSelect={handleIngredientSelect}
          />
        )
      }

      {
        showUnitModal && (
          <UnitSearchModal
            visible={showUnitModal}
            onClose={() => setShowUnitModal(false)}
            onSelect={handleUnitSelect}
          />
        )
      }
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
  },
  ingredientSection: {
    marginBottom: 8,
  },
  unitSection: {
    marginBottom: 8,
  },
  buttonIcon: {
    marginRight: 8,
  },
  selectorButton: {
    justifyContent: 'flex-start',
  },
  selectorButtonTitle: {
    fontSize: 16,
  },
  amountSection: {},
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 10,
  },
  amountInput: {
    paddingHorizontal: 0,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  dateText: {
    marginLeft: 8,
    fontSize: 16,
  },
  deleteButton: {
    marginTop: 16,
  },
  deleteButtonText: {},
}); 