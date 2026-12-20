import { Box, TextField } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import { useFormContext, Controller } from 'react-hook-form';
import dayjs from 'dayjs';
import type { CreatePhReading } from '../../../../schemas/phReadings';

interface PhReadingFormProps {
  isPending: boolean;
}

export function PhReadingForm({ isPending }: PhReadingFormProps) {
  const { control, register, formState: { errors } } = useFormContext<CreatePhReading>();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
      <TextField
        label="pH Value"
        type="number"
        fullWidth
        required
        disabled={isPending}
        error={!!errors.phValue}
        helperText={errors.phValue?.message}
        slotProps={{ htmlInput: { step: 0.1, min: 0, max: 14 } }}
        {...register('phValue', { valueAsNumber: true })}
      />

      <Controller
        name="date"
        control={control}
        render={({ field, fieldState }) => (
          <DatePicker
            label="Reading Date"
            value={dayjs(field.value)}
            onChange={(date: dayjs.Dayjs | null) => field.onChange(date?.toISOString() ?? '')}
            disabled={isPending}
            slotProps={{
              textField: {
                fullWidth: true,
                required: true,
                error: !!fieldState.error,
                helperText: fieldState.error?.message
              }
            }}
          />
        )}
      />

      <Controller
        name="notes"
        control={control}
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            label="Notes (optional)"
            multiline
            rows={2}
            fullWidth
            disabled={isPending}
            error={!!fieldState.error}
            helperText={fieldState.error?.message}
            slotProps={{ htmlInput: { maxLength: 10000 } }}
          />
        )}
      />
    </Box>
  );
} 