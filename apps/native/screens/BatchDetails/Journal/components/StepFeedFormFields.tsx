import { PreferenceSwitch } from '@/components/ui/Actions';
import { DatePicker } from '@/components/DatePicker';
import { NumberInput } from '@/components/NumberInput';
import type { UpdateStepFeed } from '@/schemas/stepFeeds';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { Icon } from '@/components/ui/Icon';
import { FormField } from '@/components/ui/Fields';
import React, { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface StepFeedFormFieldsProps {
  isPending: boolean;
}

export function StepFeedFormFields({ isPending }: StepFeedFormFieldsProps) {
  const theme = useAppTheme();
  const { data: units = [] } = useUnits();
  const volumeUnits = units.filter((u) => u.key === 'gallons' || u.key === 'liters');

  const {
    control,
    formState: { errors },
    watch,
    setValue,
  } = useFormContext<UpdateStepFeed>();

  const preFeedingSg = watch('preFeedingSg');
  const postFeedingSg = watch('postFeedingSg');
  const volumeChange = watch('volumeChange');

  const [showVolume, setShowVolume] = useState<boolean>(volumeChange != null);

  const toggleVolume = (enabled: boolean) => {
    setShowVolume(enabled);
    if (!enabled) {
      setValue('volumeChange', null, { shouldDirty: true });
      setValue('volumeChangeUnitId', null, { shouldDirty: true, shouldValidate: true });
    }
  };

  const bump =
    typeof preFeedingSg === 'number' && typeof postFeedingSg === 'number'
      ? postFeedingSg - preFeedingSg
      : null;

  return (
    <View>
      <Controller
        name="date"
        control={control}
        render={({ field: { onChange, value } }) => (
          <DatePicker value={value || ''} onChange={onChange} label="Measurement Date" />
        )}
      />

      <View style={[styles.section, { borderColor: theme.colors.divider }]}>
        <AppText style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Gravity Measurements
        </AppText>
        <Controller
          name="preFeedingSg"
          control={control}
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <NumberInput
              label="Pre-Feeding Gravity (SG)"
              value={value ?? undefined}
              onChange={onChange}
              error={error?.message}
            />
          )}
        />
        <View style={styles.arrow}>
          <Icon
            name="arrow-down-bold"
            type="material-community"
            size={28}
            color={theme.colors.primary}
          />
        </View>
        <Controller
          name="postFeedingSg"
          control={control}
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <NumberInput
              label="Post-Feeding Gravity (SG)"
              value={value ?? undefined}
              onChange={onChange}
              error={error?.message}
            />
          )}
        />
        {bump !== null && bump >= 0 && (
          <AppText style={[styles.bumpHint, { color: theme.colors.muted }]}>
            Gravity bump: +{bump.toFixed(3)}
          </AppText>
        )}
      </View>

      <TouchableOpacity
        style={styles.toggleRow}
        onPress={() => toggleVolume(!showVolume)}
        activeOpacity={0.7}
      >
        <View style={styles.toggleLabel}>
          <AppText style={[styles.toggleTitle, { color: theme.colors.text }]}>
            Total volume changed
          </AppText>
          <AppText style={[styles.toggleSubtitle, { color: theme.colors.muted }]}>
            Optional. Tick if this addition raised the batch&apos;s total liquid volume.
          </AppText>
        </View>
        <PreferenceSwitch
          accessibilityLabel="Update batch volume"
          value={showVolume}
          onValueChange={toggleVolume}
        />
      </TouchableOpacity>
      {showVolume && (
        <View>
          <Controller
            name="volumeChange"
            control={control}
            render={({ field: { onChange, value } }) => (
              <NumberInput
                label="Volume change"
                value={value ?? undefined}
                onChange={(num) => onChange(num ?? null)}
                error={errors.volumeChange?.message}
              />
            )}
          />
          {errors.volumeChangeUnitId && (
            <AppText style={{ color: theme.colors.error }}>
              {errors.volumeChangeUnitId.message}
            </AppText>
          )}
          {volumeUnits.length > 0 && (
            <View style={styles.unitToggleContainer}>
              {volumeUnits.map((u) => {
                const selected = watch('volumeChangeUnitId') === u.id;
                return (
                  <TouchableOpacity
                    key={u.id}
                    style={[
                      styles.unitButton,
                      selected
                        ? { backgroundColor: theme.colors.primary }
                        : { backgroundColor: theme.colors.subtle },
                    ]}
                    onPress={() =>
                      setValue('volumeChangeUnitId', u.id, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  >
                    <AppText
                      style={[
                        styles.unitButtonText,
                        { color: selected ? theme.colors.onPrimary : theme.colors.text },
                      ]}
                    >
                      {u.abbreviation}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      )}

      <Controller
        name="notes"
        control={control}
        render={({ field: { onChange, value } }) => (
          <FormField
            placeholder="Notes (optional)"
            value={value || ''}
            onChangeText={onChange}
            multiline
            numberOfLines={2}
            leftIcon={<Icon name="note" type="material" size={20} color={theme.colors.muted} />}
            containerStyle={styles.input}
            maxLength={10000}
            error={errors?.notes?.message}
            disabled={isPending}
            style={{ color: theme.colors.muted }}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingVertical: 14, borderBottomWidth: 1 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  arrow: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  bumpHint: {
    fontSize: 12,
    marginTop: 4,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  toggleLabel: {
    flex: 1,
    marginRight: 8,
  },
  toggleTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  toggleSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  input: {
    marginBottom: 16,
  },
  unitToggleContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  unitButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
  },
  unitButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
