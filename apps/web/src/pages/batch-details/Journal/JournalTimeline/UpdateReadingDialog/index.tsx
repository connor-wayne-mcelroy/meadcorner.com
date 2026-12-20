import { useState } from 'react';
import {
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
} from '@mui/material';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updateReadingSchema, type UpdateReading } from '../../../../../schemas/readings';
import { useDeleteReading } from './useDeleteReading';
import type { Reading } from '../../../../../api/readings';
import { ReadingForm } from '../../components/ReadingForm';
import { ConfirmDialog } from '../../../../../components/ConfirmDialog';
import { useReadings } from '../useBatchJournalData/useReadings';
import { useUpdateReading } from './useUpdateReading';

interface UpdateReadingDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  reading: Reading;
}

export function UpdateReadingDialog({ open, onClose, batchId, reading }: UpdateReadingDialogProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const { data: readings = [] } = useReadings({ batchId });
  const hasExistingFinalReading = readings.some((r) => r.isFinal && r.id !== reading.id);

  const methods = useForm<UpdateReading>({
    defaultValues: {
      ...reading,
      notes: reading.notes || '',
    },
    resolver: zodResolver(updateReadingSchema),
    mode: 'onChange',
  });

  const updateReadingMutation = useUpdateReading({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    },
  });
  const deleteReadingMutation = useDeleteReading({
    batchId,
    onSuccess: () => {
      setShowDeleteConfirm(false);
      methods.reset();
      onClose();
    },
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    updateReadingMutation.mutate({
      readingId: reading.id,
      wasFinal: reading.isFinal,
      data,
    });
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = () => {
    deleteReadingMutation.mutate(reading.id);
  };

  const handleClose = () => {
    setShowDeleteConfirm(false);
    methods.reset();
    onClose();
  };

  const isPending = updateReadingMutation.isPending || deleteReadingMutation.isPending;

  return (
    <>
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <FormProvider {...methods}>
          <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
            <DialogTitle>Edit Reading</DialogTitle>
            <DialogContent>
              {updateReadingMutation.data?.completed === false && (
                <Alert severity="warning">
                  Reading saved. Mark the batch complete in Edit batch to finish.
                </Alert>
              )}
              {updateReadingMutation.isError && (
                <Alert severity="error">Couldn’t save the reading. Please try again.</Alert>
              )}
              <ReadingForm
                isPending={isPending}
                hasExistingFinalReading={hasExistingFinalReading}
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={handleDeleteClick} color="error" disabled={isPending}>
                {deleteReadingMutation.isPending ? 'Deleting...' : 'Delete'}
              </Button>
              <Button onClick={handleClose}>Cancel</Button>
              <Button
                type="submit"
                variant="contained"
                disabled={isPending || !methods.formState.isValid || !methods.formState.isDirty}
              >
                {updateReadingMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogActions>
          </Box>
        </FormProvider>
      </Dialog>

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete Reading"
        description="Are you sure you want to delete this reading? This action cannot be undone."
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        isSubmitting={deleteReadingMutation.isPending}
      />
    </>
  );
}
