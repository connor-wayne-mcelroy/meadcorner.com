import Alert from '@mui/material/Alert';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box } from '@mui/material';
import { ReadingForm } from '../../components/ReadingForm';
import {
  createReadingSchema,
  type CreateReading,
  readingDefaults,
} from '../../../../../schemas/readings';
import { useCreateReading } from './useCreateReading';
import { useReadings } from '../../JournalTimeline/useBatchJournalData/useReadings';

interface CreateReadingDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
}

export function CreateReadingDialog({ open, onClose, batchId }: CreateReadingDialogProps) {
  // Get current readings to check if a final gravity reading already exists
  const { data: readings = [] } = useReadings({ batchId });
  const hasExistingFinalReading = readings.some((r) => r.isFinal);

  const methods = useForm<CreateReading>({
    defaultValues: readingDefaults(),
    resolver: zodResolver(createReadingSchema),
    mode: 'onChange',
  });

  const createReadingMutation = useCreateReading({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    },
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    createReadingMutation.mutate(data);
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <FormProvider {...methods}>
        <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
          <DialogTitle>Add Reading</DialogTitle>
          <DialogContent>
            {createReadingMutation.isError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Couldn’t save this entry. Check your connection and try again.
              </Alert>
            )}
            <ReadingForm
              isPending={createReadingMutation.isPending}
              hasExistingFinalReading={hasExistingFinalReading}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={
                createReadingMutation.isPending ||
                !methods.formState.isValid ||
                !methods.formState.isDirty
              }
            >
              {createReadingMutation.isPending ? 'Adding...' : 'Add Reading'}
            </Button>
          </DialogActions>
        </Box>
      </FormProvider>
    </Dialog>
  );
}
