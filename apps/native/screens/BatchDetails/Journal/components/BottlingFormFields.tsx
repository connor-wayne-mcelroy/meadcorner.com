import { DatePicker } from '@/components/DatePicker';
import { NumberInput } from '@/components/NumberInput';
import type { CreateBottling } from '@/schemas/bottlings';
import type { CarbonationType } from '@/api/carbonationTypes';
import type { Unit } from '@/api/units';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { Icon } from '@/components/ui/Icon';
import { FormField } from '@/components/ui/Fields';
import React, { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { UnitSearchModal } from '../../components/UnitSearchModal';

interface BottlingFormFieldsProps {
  isPending: boolean;
  units: Unit[];
  carbonationTypes: CarbonationType[];
  carbonationTypesLoading: boolean;
}

export function BottlingFormFields({
  isPending,
  units,
  carbonationTypes,
  carbonationTypesLoading,
}: BottlingFormFieldsProps) {
  const theme = useAppTheme();
  const [showUnitModal, setShowUnitModal] = useState(false);

  const {
    control,
    formState: { errors },
    setValue,
  } = useFormContext<CreateBottling>();

  return (
    <>
      <Controller
        name="date"
        control={control}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <DatePicker
            value={value}
            onChange={onChange}
            label="Date"
            disabled={isPending}
            errorMessage={error?.message}
          />
        )}
      />

      <Controller
        name="bottleCount"
        control={control}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <NumberInput
            value={value}
            onChange={onChange}
            label="Bottle Count"
            error={error?.message}
          />
        )}
      />

      <View style={styles.bottleSizeSection}>
        <View style={styles.bottleSizeRow}>
          <Controller
            name="bottleSize"
            control={control}
            render={({ field: { onChange, value }, fieldState: { error } }) => (
              <View style={styles.bottleSizeInput}>
                <NumberInput
                  label="Size"
                  value={value}
                  onChange={onChange}
                  error={error?.message}
                />
              </View>
            )}
          />

          <Controller
            name="unitId"
            control={control}
            render={({ field: { onChange, value } }) => {
              const selectedUnit = units.find((unit) => unit.id === value);
              return (
                <>
                  <TouchableOpacity
                    style={[
                      styles.unitButton,
                      {
                        backgroundColor: theme.colors.surfaceMuted,
                        borderColor: theme.colors.surfaceMutedStrong,
                      },
                    ]}
                    onPress={() => setShowUnitModal(true)}
                    disabled={isPending}
                  >
                    <AppText style={[styles.unitButtonText, { color: theme.colors.text }]}>
                      {selectedUnit ? selectedUnit.abbreviation : 'Select Unit'}
                    </AppText>
                    <Icon
                      name="arrow-drop-down"
                      type="material"
                      size={20}
                      color={theme.colors.muted}
                    />
                  </TouchableOpacity>
                  {errors?.unitId && (
                    <AppText style={styles.errorText}>{errors.unitId.message}</AppText>
                  )}
                </>
              );
            }}
          />
        </View>
      </View>

      <Controller
        name="notes"
        control={control}
        render={({ field: { onChange, value } }) => (
          <FormField
            placeholder="Add notes about this bottling session"
            value={value || ''}
            onChangeText={onChange}
            multiline
            numberOfLines={3}
            leftIcon={<Icon name="note" type="material" size={20} color={theme.colors.muted} />}
            containerStyle={styles.input}
            maxLength={10000}
            style={{ color: theme.colors.text }}
          />
        )}
      />

      <View style={styles.carbonationSection}>
        <AppText style={styles.pickerLabel}>Carbonation Type</AppText>
        <View style={styles.carbonationChips}>
          {carbonationTypesLoading ? (
            <AppText style={styles.loadingText}>Loading carbonation types...</AppText>
          ) : (
            carbonationTypes.map((type) => (
              <Controller
                key={type.id}
                name="carbonationTypeId"
                control={control}
                render={({ field: { onChange, value } }) => (
                  <TouchableOpacity
                    style={[
                      styles.carbonationChip,
                      { backgroundColor: theme.colors.background },
                      value === type.id && [
                        styles.carbonationChipSelected,
                        { backgroundColor: theme.colors.primary },
                      ],
                    ]}
                    onPress={() => onChange(type.id)}
                    disabled={isPending}
                  >
                    <AppText
                      style={[
                        styles.carbonationChipText,
                        { color: theme.colors.text },
                        value === type.id && [
                          styles.carbonationChipTextSelected,
                          { color: theme.colors.onPrimary },
                        ],
                      ]}
                    >
                      {type.name}
                    </AppText>
                  </TouchableOpacity>
                )}
              />
            ))
          )}
        </View>
      </View>

      <UnitSearchModal
        visible={showUnitModal}
        onClose={() => setShowUnitModal(false)}
        onSelect={(unit) => {
          setShowUnitModal(false);
          setValue('unitId', unit.id, { shouldValidate: true, shouldDirty: true });
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  input: {
    marginBottom: 16,
  },
  bottleSizeSection: {
    marginBottom: 16,
  },
  pickerLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  bottleSizeRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  bottleSizeInput: {
    flex: 1,
    marginBottom: 0,
  },
  unitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    minWidth: 120,
    borderWidth: 1,
  },
  unitButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  errorText: {
    fontSize: 12,
    marginTop: 4,
  },
  carbonationSection: {
    marginBottom: 16,
  },
  carbonationChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  carbonationChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  carbonationChipSelected: {
    borderWidth: 0,
  },
  carbonationChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  carbonationChipTextSelected: {
    fontWeight: '600',
  },
  loadingText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
});
