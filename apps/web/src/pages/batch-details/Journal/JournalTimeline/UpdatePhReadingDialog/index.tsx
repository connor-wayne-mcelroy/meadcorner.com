import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box } from '@mui/material';
import { PhReadingForm } from '../../components/PhReadingForm';
import { updatePhReadingSchema, type UpdatePhReading } from '../../../../../schemas/phReadings';
import type { PhReading } from '../../../../../api/phReadings';
import { useUpdatePhReading } from './useUpdatePhReading';
import { useDeletePhReading } from './useDeletePhReading';

interface UpdatePhReadingDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  reading: PhReading | undefined;
}

export function UpdatePhReadingDialog({
  open,
  onClose,
  batchId,
  reading,
}: UpdatePhReadingDialogProps) {
  const methods = useForm<UpdatePhReading>({
    defaultValues: reading ? {
      phValue: reading.phValue,
      date: reading.date,
      notes: reading.notes || '',
    } : {},
    resolver: zodResolver(updatePhReadingSchema),
    mode: 'onChange',
  });

  const updatePhReadingMutation = useUpdatePhReading({
    batchId,
    readingId: reading?.id,
    onSuccess: () => {
      methods.reset();
      onClose();
    }
  });

  const deletePhReadingMutation = useDeletePhReading({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    }
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    if (reading) {
      updatePhReadingMutation.mutate(data);
    }
  };

  const handleDelete = () => {
    if (reading && window.confirm('Are you sure you want to delete this pH reading?')) {
      deletePhReadingMutation.mutate(reading.id);
    }
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  if (!reading) return null;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <FormProvider {...methods}>
        <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
          <DialogTitle>Edit pH Reading</DialogTitle>
          <DialogContent>
            <PhReadingForm
              isPending={updatePhReadingMutation.isPending || deletePhReadingMutation.isPending}
            />
          </DialogContent>
          <DialogActions>
            <Button
              onClick={handleDelete}
              color="error"
              disabled={updatePhReadingMutation.isPending || deletePhReadingMutation.isPending}
            >
              Delete
            </Button>
            <Box sx={{ flex: 1 }} />
            <Button onClick={handleClose}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={updatePhReadingMutation.isPending || deletePhReadingMutation.isPending || !methods.formState.isValid || !methods.formState.isDirty}
            >
              {updatePhReadingMutation.isPending ? 'Updating...' : 'Update pH Reading'}
            </Button>
          </DialogActions>
        </Box>
      </FormProvider>
    </Dialog>
  );
} 