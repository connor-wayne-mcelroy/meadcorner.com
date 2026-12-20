import { DatePicker } from '@/components/DatePicker';
import { NumberInput } from '@/components/NumberInput';
import type { CreatePhReading } from '@/schemas/phReadings';
import { useAppTheme } from '@/theme';
import { FormField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import React, { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { View } from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

interface PhReadingFormProps {
  isPending: boolean;
  isEditMode: boolean;
}

export function PhReadingForm({
  isPending,
  isEditMode,
}: PhReadingFormProps) {
  const theme = useAppTheme();
  const [showDatePicker, setShowDatePicker] = useState(false);

  const { control, formState: { errors } } = useFormContext<CreatePhReading>();

  return (
    <View>
      <Controller
        name="phValue"
        control={control}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <NumberInput
            label="pH Value"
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
          <DatePicker
            value={value || ''}
            onChange={onChange}
            label="Date"
          />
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

      <Controller
        name="date"
        control={control}
        render={({ field: { onChange, value } }) => (
          <DateTimePickerModal
            isVisible={showDatePicker}
            mode="date"
            onConfirm={(date) => {
              onChange(date.toISOString());
              setShowDatePicker(false);
            }}
            onCancel={() => setShowDatePicker(false)}
            date={new Date(value)}
            maximumDate={new Date()}
          />
        )}
      />
    </View>
  );
}