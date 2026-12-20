import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box } from '@mui/material';
import { TemperatureReadingForm } from '../../components/TemperatureReadingForm';
import {
  updateTemperatureReadingSchema,
  type UpdateTemperatureReading,
} from '../../../../../schemas/temperatureReadings';
import type { TemperatureReading } from '../../../../../api/temperatureReadings';
import { useUpdateTemperatureReading } from './useUpdateTemperatureReading';
import { useDeleteTemperatureReading } from './useDeleteTemperatureReading';

interface UpdateTemperatureReadingDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  reading: TemperatureReading | undefined;
}

export function UpdateTemperatureReadingDialog({
  open,
  onClose,
  batchId,
  reading,
}: UpdateTemperatureReadingDialogProps) {
  const methods = useForm<UpdateTemperatureReading>({
    defaultValues: reading
      ? {
          unit: reading.unit,
          temperature: reading.temperature,
          date: reading.date,
          notes: reading.notes ?? '',
        }
      : { unit: 'F' },
    resolver: zodResolver(updateTemperatureReadingSchema),
    mode: 'onChange',
  });

  const updateMutation = useUpdateTemperatureReading({
    batchId,
    readingId: reading?.id,
    onSuccess: () => {
      methods.reset();
      onClose();
    },
  });

  const deleteMutation = useDeleteTemperatureReading({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    },
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    if (reading) {
      updateMutation.mutate(data);
    }
  };

  const handleDelete = () => {
    if (reading && window.confirm('Are you sure you want to delete this temperature reading?')) {
      deleteMutation.mutate(reading.id);
    }
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  if (!reading) return null;

  const isPending = updateMutation.isPending || deleteMutation.isPending;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <FormProvider {...methods}>
        <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
          <DialogTitle>Edit Temperature Reading</DialogTitle>
          <DialogContent>
            <TemperatureReadingForm isPending={isPending} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleDelete} color="error" disabled={isPending}>
              Delete
            </Button>
            <Box sx={{ flex: 1 }} />
            <Button onClick={handleClose}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={isPending || !methods.formState.isValid || !methods.formState.isDirty}
            >
              {updateMutation.isPending ? 'Updating...' : 'Update Temperature Reading'}
            </Button>
          </DialogActions>
        </Box>
      </FormProvider>
    </Dialog>
  );
}
