import { TextField } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import { useFormContext, Controller } from 'react-hook-form';
import dayjs from 'dayjs';
import type { CreateMeadBatch } from '../../schemas/batch';

interface BasicInfoFieldsProps {
  isPending: boolean;
}

export function BasicInfoFields({ isPending }: BasicInfoFieldsProps) {
  const { control, register, formState: { errors } } = useFormContext<CreateMeadBatch>();

  return (
    <>
      <TextField
        required
        fullWidth
        label="Batch Name"
        placeholder="Peach Cyser"
        {...register('name')}
        disabled={isPending}
        error={!!errors.name}
        helperText={errors.name?.message}
      />
      
      <Controller
        name="startDate"
        control={control}
        render={({ field, fieldState }) => (
          <DatePicker
            label="Start Date"
            value={dayjs(field.value)}
            onChange={d => field.onChange(d?.toISOString() ?? '')}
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
      
      <TextField
        fullWidth
        label="Description (optional)"
        placeholder="A sweet and fruity cyser made with peaches"
        {...register('description')}
        slotProps={{ htmlInput: { maxLength: 110 } }}
        disabled={isPending}
        error={!!errors.description}
        helperText={errors.description?.message}
      />
    </>
  );
} 