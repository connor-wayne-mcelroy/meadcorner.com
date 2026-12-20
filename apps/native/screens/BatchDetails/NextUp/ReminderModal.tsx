import type { Reminder } from '@/api/reminders';
import { CreateForm } from '@/components/CreateForm';
import { DatePicker } from '@/components/DatePicker';
import { FormModal } from '@/components/FormModal';
import { UpdateForm } from '@/components/UpdateForm';
import { useCreateReminder, useDeleteReminder, useUpdateReminder } from '@/hooks/reminders/useReminders';
import { createReminderSchema, type CreateReminder } from '@/schemas/reminders';
import { confirmDelete } from '@/utils/alerts';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppTheme } from '@/theme';
import { ActionButton } from '@/components/ui/Actions';
import { FormField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import dayjs from 'dayjs';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { REMINDER_PRESETS, atReminderHour, changedReminderFields, presetDate } from './reminderDates';

interface ReminderModalProps {
  visible: boolean;
  onClose: () => void;
  batchId: number;
  batchName?: string;
  // Edit this reminder; omit to add a new one.
  reminder?: Reminder;
}

// The shared DatePicker caps dates at today unless told otherwise.
const FAR_FUTURE = new Date(2100, 0, 1);

const emptyValues = (): CreateReminder => ({
  message: '',
  remindDate: atReminderHour(dayjs().add(1, 'day')).toISOString(),
});

export function ReminderModal({ visible, onClose, batchId, batchName, reminder }: ReminderModalProps) {
  const theme = useAppTheme();
  const isEdit = !!reminder;
  const methods = useForm<CreateReminder>({
    defaultValues: emptyValues(),
    resolver: zodResolver(createReminderSchema),
    mode: 'onChange',
  });

  useEffect(() => {
    if (!visible) return;
    methods.reset(reminder ? { message: reminder.message, remindDate: reminder.remindDate } : emptyValues());
  }, [visible, reminder, methods]);

  const createMutation = useCreateReminder(batchId, batchName, onClose);
  const updateMutation = useUpdateReminder(batchId, batchName, onClose);
  const deleteMutation = useDeleteReminder(batchId, onClose);
  const mutation = isEdit ? updateMutation : createMutation;
  const isSubmitting = mutation.isPending || deleteMutation.isPending;

  // Stays open while saving: a save that lands after the editor was
  // reopened would otherwise close it and lose the new draft.
  const handleClose = () => {
    if (isSubmitting) return;
    createMutation.reset();
    updateMutation.reset();
    deleteMutation.reset();
    onClose();
  };

  const onSubmit = methods.handleSubmit((data) => {
    if (reminder) {
      const changes = changedReminderFields(reminder, data);
      if (Object.keys(changes).length === 0) {
        handleClose();
      } else {
        updateMutation.mutate({ id: reminder.id, data: changes });
      }
    } else {
      createMutation.mutate(data);
    }
  });

  const actionButton = {
    title: isEdit ? 'Save' : 'Add Reminder',
    onPress: onSubmit,
    disabled: isSubmitting || !methods.formState.isValid || (isEdit && !methods.formState.isDirty),
    loading: mutation.isPending,
  };

  const errorMessage = mutation.error?.message ?? deleteMutation.error?.message;

  const fields = (
    <View>
      {!isEdit && (
        <View style={styles.presets}>
          {REMINDER_PRESETS.map((preset) => (
            <ActionButton
              key={preset.label}
              title={preset.label}
              variant="outline"
              compact
              buttonStyle={styles.presetButton}
              containerStyle={styles.presetContainer}
              onPress={() => {
                const opts = { shouldDirty: true, shouldValidate: true };
                methods.setValue('message', preset.message, opts);
                methods.setValue('remindDate', presetDate(preset).toISOString(), opts);
              }}
            />
          ))}
        </View>
      )}

      <Controller
        name="message"
        control={methods.control}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <FormField
            placeholder="What needs doing? e.g. Rack to secondary"
            value={value}
            onChangeText={onChange}
            leftIcon={<Icon name="event-note" type="material" size={20} color={theme.colors.muted} />}
            maxLength={500}
            error={error?.message}
            disabled={isSubmitting}
            style={{ color: theme.colors.text }}
          />
        )}
      />

      <Controller
        name="remindDate"
        control={methods.control}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <DatePicker
            label="Due"
            value={value}
            onChange={(iso) => onChange(atReminderHour(dayjs(iso)).toISOString())}
            maximumDate={FAR_FUTURE}
            disabled={isSubmitting}
            errorMessage={error ? 'Pick a date' : undefined}
          />
        )}
      />

      {errorMessage && <AppText style={{ color: theme.colors.error }}>{errorMessage}</AppText>}
    </View>
  );

  return (
    <FormModal visible={visible} onClose={handleClose}>
      {reminder ? (
        <UpdateForm
          onClose={handleClose}
          actionButton={actionButton}
          onDelete={() => {
            // Not while a save is in flight: its late success would schedule
            // an alert for the deleted reminder.
            if (isSubmitting) return;
            confirmDelete('Reminder', () => {
              if (!updateMutation.isPending && !deleteMutation.isPending) deleteMutation.mutate(reminder.id);
            });
          }}
        >
          {fields}
        </UpdateForm>
      ) : (
        <CreateForm onClose={handleClose} actionButton={actionButton}>
          {fields}
        </CreateForm>
      )}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  presetContainer: { marginRight: 0 },
  presetButton: { borderRadius: 16, paddingHorizontal: 12 },
});
