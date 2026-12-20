import { DatePicker } from '@/components/DatePicker';
import type { CreateTastingNote } from '@/schemas/tastingNotes';
import { RatingStars } from '@/components/Journal/RatingStars';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { FormField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import React, { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

interface TastingNoteFormProps {
  isPending: boolean;
}

export function TastingNoteForm({
  isPending,
}: TastingNoteFormProps) {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const theme = useAppTheme();
  const { control, formState: { errors } } = useFormContext<CreateTastingNote>();

  return (
    <View>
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

      <View style={styles.ratingContainer}>
        <AppText style={[styles.ratingLabel, { color: theme.colors.muted }]}>Rating:</AppText>
        <Controller
          name="rating"
          control={control}
          render={({ field: { onChange, value } }) => (
            <RatingStars
              rating={value}
              onRatingChange={onChange}
            />
          )}
        />
      </View>
      {errors?.rating && (
        <AppText style={[styles.errorText, { color: theme.colors.error }]}>{errors.rating.message}</AppText>
      )}

      <Controller
        name="notes"
        control={control}
        render={({ field: { onChange, value } }) => (
          <FormField
            placeholder="Notes"
            value={value || ''}
            onChangeText={onChange}
            multiline
            numberOfLines={4}
            leftIcon={<Icon name="note" type="material" size={20} color={theme.colors.muted} />}
            containerStyle={styles.notesInput}
            maxLength={10000}
            error={errors?.notes?.message}
            disabled={isPending}
            style={{ color: theme.colors.text }}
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

const styles = StyleSheet.create({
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
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  ratingLabel: {
    marginRight: 8,
    fontSize: 16,
  },
  notesInput: {
    marginBottom: 16,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 16,
  },
}); 