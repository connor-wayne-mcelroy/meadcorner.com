import Alert from '@mui/material/Alert';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box } from '@mui/material';
import { PhReadingForm } from '../../components/PhReadingForm';
import {
  createPhReadingSchema,
  type CreatePhReading,
  phReadingDefaults,
} from '../../../../../schemas/phReadings';
import { useCreatePhReading } from './useCreatePhReading';

interface CreatePhReadingDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
}

export function CreatePhReadingDialog({ open, onClose, batchId }: CreatePhReadingDialogProps) {
  const methods = useForm<CreatePhReading>({
    defaultValues: phReadingDefaults(),
    resolver: zodResolver(createPhReadingSchema),
    mode: 'onChange',
  });

  const createPhReadingMutation = useCreatePhReading({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    },
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    createPhReadingMutation.mutate(data);
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <FormProvider {...methods}>
        <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
          <DialogTitle>Add pH Reading</DialogTitle>
          <DialogContent>
            {createPhReadingMutation.isError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Couldn’t save this entry. Check your connection and try again.
              </Alert>
            )}
            <PhReadingForm isPending={createPhReadingMutation.isPending} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={
                createPhReadingMutation.isPending ||
                !methods.formState.isValid ||
                !methods.formState.isDirty
              }
            >
              {createPhReadingMutation.isPending ? 'Adding...' : 'Add pH Reading'}
            </Button>
          </DialogActions>
        </Box>
      </FormProvider>
    </Dialog>
  );
}
