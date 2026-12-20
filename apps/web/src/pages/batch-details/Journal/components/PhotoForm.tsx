import { useFormContext, Controller } from 'react-hook-form';
import { Box, TextField } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs from 'dayjs';
import type { UpdatePhoto } from '../../../../schemas/photos';

interface PhotoFormProps {
  isPending: boolean;
}

export function PhotoForm({ isPending }: PhotoFormProps) {
  const { control } = useFormContext<UpdatePhoto>();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
      <Controller
        name="date"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <DatePicker
            label="Date"
            value={dayjs(field.value)}
            onChange={(date: dayjs.Dayjs | null) => field.onChange(date?.toISOString() ?? '')}
            disabled={isPending}
            slotProps={{
              textField: {
                fullWidth: true,
                error: !!error,
                helperText: error?.message,
              }
            }}
          />
        )}
      />

      <Controller
        name="caption"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <TextField
            {...field}
            label="Caption"
            fullWidth
            disabled={isPending}
            error={!!error}
            helperText={error?.message}
            slotProps={{ htmlInput: { maxLength: 10000 } }}
          />
        )}
      />
    </Box>
  );
} 