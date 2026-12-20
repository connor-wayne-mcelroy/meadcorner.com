import { useFormContext, Controller } from 'react-hook-form';
import { Stack, TextField, MenuItem } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs from 'dayjs';
import type { CreateBottling } from '../../../../schemas/bottlings';
import type { Unit } from '../../../../api/units';
import type { CarbonationType } from '../../../../api/carbonationTypes';

interface BottlingFormProps {
  isPending: boolean;
  units: Unit[];
  carbonationTypes: CarbonationType[];
  carbonationTypesLoading: boolean;
}

export function BottlingForm({ 
  isPending, 
  units, 
  carbonationTypes, 
  carbonationTypesLoading 
}: BottlingFormProps) {
  const { control, register, formState: { errors } } = useFormContext<CreateBottling>();

  return (
    <Stack spacing={2} sx={{ mt: 1 }}>
      <Controller
        name="date"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <DatePicker
            label="Bottling Date"
            value={dayjs(field.value)}
            onChange={(date: dayjs.Dayjs | null) => field.onChange(date?.toISOString() ?? '')}
            disabled={isPending}
            slotProps={{ 
              textField: { 
                required: true, 
                fullWidth: true,
                error: !!error,
                helperText: error?.message,
              } 
            }}
          />
        )}
      />

      <TextField
        {...register('bottleCount', { valueAsNumber: true })}
        label="Number of Bottles"
        type="number"
        required
        fullWidth
        disabled={isPending}
        error={!!errors.bottleCount}
        helperText={errors.bottleCount?.message}
        slotProps={{ htmlInput: { min: 1 } }}
      />

      <TextField
        {...register('bottleSize', { valueAsNumber: true })}
        label="Bottle Size"
        type="number"
        required
        fullWidth
        disabled={isPending}
        error={!!errors.bottleSize}
        helperText={errors.bottleSize?.message}
        slotProps={{ htmlInput: { min: 1, step: 1 } }}
      />

      <Controller
        name="unitId"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <TextField 
            {...field} 
            label="Unit" 
            select 
            required 
            fullWidth
            disabled={isPending}
            error={!!error}
            helperText={error?.message}
            placeholder="Select a unit"
          >
            {units.map((unit) => (
              <MenuItem key={unit.id} value={unit.id}>
                {unit.name} ({unit.abbreviation})
              </MenuItem>
            ))}
          </TextField>
        )}
      />

      <Controller
        name="carbonationTypeId"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <TextField
            {...field}
            label="Carbonation"
            select
            required
            fullWidth
            disabled={isPending || carbonationTypesLoading}
            error={!!error}
            helperText={error?.message}
          >
            {carbonationTypes.map((type) => (
              <MenuItem key={type.id} value={type.id}>
                {type.name}
              </MenuItem>
            ))}
          </TextField>
        )}
      />

      <Controller
        name="notes"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <TextField
            {...field}
            label="Notes"
            multiline
            rows={3}
            fullWidth
            disabled={isPending}
            error={!!error}
            helperText={error?.message}
            slotProps={{ htmlInput: { maxLength: 10000 } }}
          />
        )}
      />
    </Stack>
  );
} 