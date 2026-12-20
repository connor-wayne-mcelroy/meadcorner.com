import { Box, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import { useFormContext, Controller } from 'react-hook-form';
import dayjs from 'dayjs';
import type { CreateTemperatureReading } from '../../../../schemas/temperatureReadings';

interface TemperatureReadingFormProps {
  isPending: boolean;
}

export function TemperatureReadingForm({ isPending }: TemperatureReadingFormProps) {
  const { control, register, formState: { errors } } = useFormContext<CreateTemperatureReading>();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
        <TextField
          label="Temperature"
          type="number"
          fullWidth
          required
          disabled={isPending}
          error={!!errors.temperature}
          helperText={errors.temperature?.message}
          slotProps={{ htmlInput: { step: 0.1 } }}
          {...register('temperature', { valueAsNumber: true })}
        />
        <Controller
          name="unit"
          control={control}
          render={({ field }) => (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
              <Typography variant="caption" sx={{ mb: 0.5, color: 'text.secondary' }}>
                Unit
              </Typography>
              <ToggleButtonGroup
                value={field.value}
                exclusive
                disabled={isPending}
                onChange={(_, value) => { if (value) field.onChange(value); }}
                size="medium"
              >
                <ToggleButton value="F">&deg;F</ToggleButton>
                <ToggleButton value="C">&deg;C</ToggleButton>
              </ToggleButtonGroup>
            </Box>
          )}
        />
      </Box>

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
            value={field.value ?? ''}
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
