import { DatePicker } from '@/components/DatePicker';
import { NumberInput } from '@/components/NumberInput';
import type { CreateTemperatureReading } from '@/schemas/temperatureReadings';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { SegmentedControl } from '@/components/ui/Actions';
import { FormField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { View } from 'react-native';

interface TemperatureReadingFormProps {
  isPending: boolean;
  isEditMode: boolean;
}

const UNIT_OPTIONS: ('F' | 'C')[] = ['F', 'C'];

export function TemperatureReadingForm({ isPending }: TemperatureReadingFormProps) {
  const theme = useAppTheme();
  const {
    control,
    formState: { errors },
  } = useFormContext<CreateTemperatureReading>();

  return (
    <View>
      <Controller
        name="unit"
        control={control}
        render={({ field: { onChange, value } }) => (
          <View style={{ marginBottom: 8 }}>
            <AppText
              style={{ fontSize: 15, fontWeight: '600', color: theme.colors.text, marginBottom: 4 }}
            >
              Unit
            </AppText>
            <SegmentedControl
              buttons={['\u00b0F', '\u00b0C']}
              selectedIndex={UNIT_OPTIONS.indexOf(value)}
              onPress={(index) => onChange(UNIT_OPTIONS[index])}
              disabled={isPending}
              style={{ marginBottom: 8, marginHorizontal: 0 }}
            />
          </View>
        )}
      />

      <Controller
        name="temperature"
        control={control}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <NumberInput
            label="Temperature"
            disabled={isPending}
            value={value}
            onChange={onChange}
            error={error?.message}
          />
        )}
      />

      <Controller
        name="date"
        control={control}
        render={({ field: { onChange, value } }) => (
          <DatePicker value={value || ''} onChange={onChange} label="Date" />
        )}
      />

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
            maxLength={10000}
            error={errors?.notes?.message}
            disabled={isPending}
          />
        )}
      />
    </View>
  );
}
