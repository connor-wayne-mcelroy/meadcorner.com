import { NumberInput } from '@/components/NumberInput';
import type { CreateBatchIngredient } from '@/schemas/batchIngredients';
import type { Ingredient } from '@/api/ingredients';
import type { Unit } from '@/api/units';
import { useAppTheme } from '@/theme';
import { ActionButton } from '@/components/ui/Actions';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { FormField } from '@/components/ui/Fields';
import { Controller, useFormContext } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

interface BatchIngredientFormProps {
  selectedIngredient: Ingredient | null;
  onIngredientSelect: () => void;
  selectedUnit: Unit | null;
  onUnitSelect: () => void;
  showDelete?: boolean;
  onDelete?: () => void;
}

export function BatchIngredientForm({
  selectedIngredient,
  onIngredientSelect,
  selectedUnit,
  onUnitSelect,
  showDelete = false,
  onDelete,
}: BatchIngredientFormProps) {
  const theme = useAppTheme();
  const { control } = useFormContext<CreateBatchIngredient>();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.ingredientSection}>
          <ActionButton
            title={selectedIngredient?.name ?? 'Select Ingredient'}
            onPress={onIngredientSelect}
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
        </View>

        <View style={styles.unitSection}>
          <ActionButton
            title={selectedUnit?.name ?? 'Select Unit'}
            onPress={onUnitSelect}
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

        <View style={styles.notesSection}>
          <AppText style={[styles.sectionTitle, { color: theme.colors.muted }]}>Notes (Optional)</AppText>
          <Controller
            name="notes"
            control={control}
            render={({ field: { onChange, value }, fieldState: { error } }) => (
              <FormField
                placeholder="Add notes about this ingredient"
                value={value || ""}
                onChangeText={onChange}
                multiline
                numberOfLines={3}
                leftIcon={{ type: 'material', name: 'note', color: theme.colors.primary }}
                containerStyle={styles.notesInput}
                maxLength={10000}
                error={error?.message}
                style={{ color: theme.colors.muted }}
              />
            )}
          />
        </View>

        {showDelete && onDelete && (
          <ActionButton
            title="Delete Ingredient"
            onPress={onDelete}
            variant="outline"
            buttonStyle={[styles.deleteButton, { borderColor: theme.colors.error }]}
            titleStyle={[styles.deleteButtonText, { color: theme.colors.error }]}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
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
  notesSection: {},
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 10,
  },
  notesInput: {
    paddingHorizontal: 0,
  },
  deleteButton: {
    marginTop: 16,
  },
  deleteButtonText: {},
}); 