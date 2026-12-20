import { FormControlLabel, Checkbox } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import { useFormContext, Controller } from 'react-hook-form';
import dayjs from 'dayjs';
import type { CreateMeadBatch } from '../../schemas/batch';

interface FermentationFieldsProps {
  isPending: boolean;
}

export function FermentationFields({ isPending }: FermentationFieldsProps) {
  const { control, watch } = useFormContext<CreateMeadBatch>();
  const fermentationCompleted = watch('fermentationCompleted');

  return (
    <>
      <Controller
        name="fermentationCompleted"
        control={control}
        render={({ field }) => (
          <FormControlLabel
            control={
              <Checkbox
                checked={field.value}
                onChange={field.onChange}
                disabled={isPending}
              />
            }
            label="Fermentation Completed"
          />
        )}
      />

      {fermentationCompleted && (
        <Controller
          name="fermentationCompletedAt"
          control={control}
          render={({ field, fieldState }) => (
            <DatePicker
              label="Fermentation Completed Date"
              value={field.value ? dayjs(field.value) : undefined}
              onChange={d => field.onChange(d ? d.toISOString() : null)}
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
      )}
    </>
  );
} 