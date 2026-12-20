import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs from 'dayjs';
import { createReminderSchema, type CreateReminder } from '../../../schemas/reminders';
import type { Reminder } from '../../../api/reminders';
import { REMINDER_PRESETS, atReminderHour, changedReminderFields, presetDate } from './reminderDates';
import { useCreateReminder, useUpdateReminder } from './useReminders';

interface ReminderDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  // Edit this reminder; omit to add a new one.
  reminder?: Reminder;
}

const emptyValues = (): CreateReminder => ({
  message: '',
  remindDate: atReminderHour(dayjs().add(1, 'day')).toISOString(),
});

export function ReminderDialog({ open, onClose, batchId, reminder }: ReminderDialogProps) {
  const isEdit = !!reminder;
  const methods = useForm<CreateReminder>({
    defaultValues: emptyValues(),
    resolver: zodResolver(createReminderSchema),
    mode: 'onChange',
  });

  useEffect(() => {
    if (!open) return;
    methods.reset(reminder ? { message: reminder.message, remindDate: reminder.remindDate } : emptyValues());
  }, [open, reminder, methods]);

  const createMutation = useCreateReminder(batchId, onClose);
  const updateMutation = useUpdateReminder(batchId, onClose);
  const mutation = isEdit ? updateMutation : createMutation;

  // Stays open while saving: a save that lands after the editor was
  // reopened would otherwise close it and lose the new draft.
  const handleClose = () => {
    if (createMutation.isPending || updateMutation.isPending) return;
    createMutation.reset();
    updateMutation.reset();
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

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <Box component="form" onSubmit={onSubmit}>
        <DialogTitle>{isEdit ? 'Edit reminder' : 'Add reminder'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {!isEdit && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {REMINDER_PRESETS.map((preset) => (
                  <Chip
                    key={preset.label}
                    label={preset.label}
                    variant="outlined"
                    onClick={() => {
                      const opts = { shouldDirty: true, shouldValidate: true };
                      methods.setValue('message', preset.message, opts);
                      methods.setValue('remindDate', presetDate(preset).toISOString(), opts);
                    }}
                  />
                ))}
              </Box>
            )}

            <Controller
              name="message"
              control={methods.control}
              render={({ field, fieldState: { error } }) => (
                <TextField
                  {...field}
                  label="What needs doing?"
                  placeholder="e.g. Rack to secondary"
                  fullWidth
                  required
                  autoFocus={isEdit}
                  disabled={mutation.isPending}
                  error={!!error}
                  helperText={error?.message}
                  slotProps={{ htmlInput: { maxLength: 500 } }}
                />
              )}
            />

            <Controller
              name="remindDate"
              control={methods.control}
              render={({ field, fieldState: { error } }) => (
                <DatePicker
                  label="Due"
                  value={field.value ? dayjs(field.value) : null}
                  onChange={(date: dayjs.Dayjs | null) =>
                    field.onChange(date && date.isValid() ? atReminderHour(date).toISOString() : '')
                  }
                  disabled={mutation.isPending}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      required: true,
                      error: !!error,
                      helperText: error ? 'Pick a date' : undefined,
                    },
                  }}
                />
              )}
            />

            {mutation.error && <Alert severity="error">{mutation.error.message}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button
            type="submit"
            variant="contained"
            disabled={mutation.isPending || !methods.formState.isValid || (isEdit && !methods.formState.isDirty)}
          >
            {mutation.isPending ? 'Saving...' : isEdit ? 'Save' : 'Add'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
