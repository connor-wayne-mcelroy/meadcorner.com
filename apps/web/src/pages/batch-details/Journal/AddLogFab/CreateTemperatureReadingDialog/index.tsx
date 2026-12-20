import Alert from '@mui/material/Alert';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box } from '@mui/material';
import { TemperatureReadingForm } from '../../components/TemperatureReadingForm';
import {
  createTemperatureReadingSchema,
  type CreateTemperatureReading,
  temperatureReadingDefaults,
} from '../../../../../schemas/temperatureReadings';
import { useCreateTemperatureReading } from './useCreateTemperatureReading';

interface CreateTemperatureReadingDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
}

export function CreateTemperatureReadingDialog({
  open,
  onClose,
  batchId,
}: CreateTemperatureReadingDialogProps) {
  const methods = useForm<CreateTemperatureReading>({
    defaultValues: temperatureReadingDefaults(),
    resolver: zodResolver(createTemperatureReadingSchema),
    mode: 'onChange',
  });

  const createMutation = useCreateTemperatureReading({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    },
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    createMutation.mutate(data);
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <FormProvider {...methods}>
        <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
          <DialogTitle>Add Temperature Reading</DialogTitle>
          <DialogContent>
            {createMutation.isError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Couldn’t save this entry. Check your connection and try again.
              </Alert>
            )}
            <TemperatureReadingForm isPending={createMutation.isPending} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={
                createMutation.isPending || !methods.formState.isValid || !methods.formState.isDirty
              }
            >
              {createMutation.isPending ? 'Adding...' : 'Add Temperature Reading'}
            </Button>
          </DialogActions>
        </Box>
      </FormProvider>
    </Dialog>
  );
}
