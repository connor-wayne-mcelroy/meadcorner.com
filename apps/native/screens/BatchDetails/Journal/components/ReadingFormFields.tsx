import { PreferenceSwitch } from '@/components/ui/Actions';
import { DatePicker } from '@/components/DatePicker';
import { NumberInput } from '@/components/NumberInput';
import type { CreateReading } from '@/schemas/readings';
import { useAppTheme } from '@/theme';
import { FormField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { Controller, useFormContext } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

interface ReadingFormFieldsProps {
  isPending: boolean;
  hasExistingFinalReading: boolean;
  isEditMode: boolean;
}

export function ReadingFormFields({
  isPending,
  hasExistingFinalReading,
  isEditMode,
}: ReadingFormFieldsProps) {
  const theme = useAppTheme();
  const { control, formState: { errors } } = useFormContext<CreateReading>();

  return (
    <View>
      <Controller
        name="specificGravity"
        control={control}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <NumberInput
            label="Specific Gravity"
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
            containerStyle={styles.input}
            maxLength={10000}
            error={errors?.notes?.message}
            disabled={isPending}
            style={{ color: theme.colors.muted }}
          />
        )}
      />

      <Controller
        name="isFinal"
        control={control}
        render={({ field: { onChange, value } }) => (
          <View style={styles.switchRow}>
            <View style={styles.switchLabelContainer}>
              <AppText style={[
                styles.switchLabel,
                { color: theme.colors.text },
                hasExistingFinalReading && { color: theme.colors.muted }
              ]}>
                Final Reading
              </AppText>
              {hasExistingFinalReading && (
                <AppText style={[styles.disabledMessage, { color: theme.colors.muted }]}>
                  This batch already has a final gravity reading
                </AppText>
              )}
            </View>
            <PreferenceSwitch accessibilityLabel="Final reading"
              value={value}
              onValueChange={onChange}
              disabled={hasExistingFinalReading || isPending}
            />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    marginBottom: 16,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  dateText: {
    marginLeft: 8,
    fontSize: 16,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  switchLabelContainer: {
    flex: 1,
    marginRight: 8,
  },
  switchLabel: {
    fontSize: 16,
  },
  disabledText: {},
  disabledMessage: {
    fontSize: 12,
    marginTop: 2,
  },
}); 