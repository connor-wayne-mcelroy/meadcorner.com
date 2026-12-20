import { useFormContext, Controller } from 'react-hook-form';
import { Box, TextField } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs from 'dayjs';
import type { CreateNote } from '../../../../schemas/notes';

interface NoteFormProps {
  isPending: boolean;
}

export function NoteForm({ isPending }: NoteFormProps) {
  const { control } = useFormContext<CreateNote>();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
      <Controller
        name="title"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <TextField
            {...field}
            label="Title (Optional)"
            placeholder="Enter a title for your note"
            fullWidth
            disabled={isPending}
            error={!!error}
            helperText={error?.message}
            slotProps={{ htmlInput: { maxLength: 255 } }}
          />
        )}
      />

      <Controller
        name="content"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <TextField
            {...field}
            label="Content"
            placeholder="Write your note here..."
            multiline
            rows={6}
            fullWidth
            required
            disabled={isPending}
            error={!!error}
            helperText={error?.message || 'Required'}
            slotProps={{ htmlInput: { maxLength: 10000 } }}
          />
        )}
      />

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
                required: true,
                error: !!error,
                helperText: error?.message,
              }
            }}
          />
        )}
      />
    </Box>
  );
}
