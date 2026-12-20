import { useFormContext, Controller } from 'react-hook-form';
import { Box, TextField, Rating, Typography } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs from 'dayjs';
import type { CreateTastingNote } from '../../../../schemas/tastingNotes';

interface TastingNoteFormProps {
  isPending: boolean;
}

export function TastingNoteForm({ isPending }: TastingNoteFormProps) {
  const { control } = useFormContext<CreateTastingNote>();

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
        name="rating"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <Box>
            <Typography component="legend" color={error ? 'error' : undefined}>
              Rating
            </Typography>
            <Rating
              value={field.value}
              onChange={(_, value) => field.onChange(value || 0)}
              max={5}
              disabled={isPending}
            />
            {error && (
              <Typography variant="caption" color="error" sx={{ mt: 0.5, display: 'block' }}>
                {error.message}
              </Typography>
            )}
          </Box>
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
    </Box>
  );
} 