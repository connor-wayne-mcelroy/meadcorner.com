import { Box, TextField, FormControlLabel, Checkbox, Tooltip } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import { useFormContext, Controller } from 'react-hook-form';
import dayjs from 'dayjs';
import type { CreateReading } from '../../../../schemas/readings';

interface ReadingFormProps {
  isPending: boolean;
  hasExistingFinalReading: boolean;
}

export function ReadingForm({ isPending, hasExistingFinalReading }: ReadingFormProps) {
  const { control, register, formState: { errors } } = useFormContext<CreateReading>();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
      <TextField
        label="Specific Gravity"
        type="number"
        fullWidth
        required
        disabled={isPending}
        error={!!errors.specificGravity}
        helperText={errors.specificGravity?.message}
        slotProps={{ htmlInput: { step: 0.001, min: 0.8, max: 1.2 } }}
        {...register('specificGravity', { valueAsNumber: true })}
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

      <Controller
        name="isFinal"
        control={control}
        render={({ field }) => (
          <Tooltip
            title={hasExistingFinalReading ? "This batch already has a final gravity reading. Only one final gravity reading is allowed per batch." : ""}
            placement="top"
          >
            <FormControlLabel
              control={
                <Checkbox
                  {...field}
                  checked={field.value}
                  onChange={field.onChange}
                  disabled={isPending || hasExistingFinalReading}
                />
              }
              label="Final Gravity Reading"
            />
          </Tooltip>
        )}
      />
    </Box>
  );
} 