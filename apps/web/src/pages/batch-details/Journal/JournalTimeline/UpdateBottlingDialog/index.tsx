import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
} from '@mui/material';
import { useState } from 'react';
import { useCarbonationTypes } from '../../useCarbonationTypes';
import { BottlingForm } from '../../components/BottlingForm';
import { useDeleteBottling } from './useDeleteBottling';
import { ConfirmDialog } from '../../../../../components/ConfirmDialog';
import type { Bottling } from '../../../../../api/bottlings';
import type { Unit } from '../../../../../api/units';
import { updateBottlingSchema, type UpdateBottling } from '../../../../../schemas/bottlings';
import { useUpdateBottling } from './useUpdateBottling';

interface UpdateBottlingDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  units: Unit[];
  bottling: Bottling;
}

export function UpdateBottlingDialog({
  open,
  onClose,
  batchId,
  units,
  bottling,
}: UpdateBottlingDialogProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { data: carbonationTypes = [], isLoading: carbonationTypesLoading } = useCarbonationTypes();

  const methods = useForm<UpdateBottling>({
    defaultValues: {
      date: bottling.date,
      bottleCount: bottling.bottleCount,
      bottleSize: bottling.bottleSize,
      unitId: bottling.unitId ?? undefined,
      carbonationTypeId: bottling.carbonationTypeId ?? undefined,
      notes: bottling.notes || '',
    },
    resolver: zodResolver(updateBottlingSchema),
    mode: 'onChange',
  });

  const updateMutation = useUpdateBottling({
    batchId,
    bottlingId: bottling.id,
    onSuccess: () => {
      methods.reset();
      onClose();
    }
  });

  const deleteMutation = useDeleteBottling({
    batchId,
    onSuccess: () => {
      setShowDeleteConfirm(false);
      onClose();
    }
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    updateMutation.mutate(data);
  };

  const handleClose = () => {
    setShowDeleteConfirm(false);
    methods.reset();
    onClose();
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = () => {
    deleteMutation.mutate(bottling.id);
  };

  const isPending = updateMutation.isPending || deleteMutation.isPending;

  return (
    <>
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <FormProvider {...methods}>
          <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
            <DialogTitle>Edit Bottling</DialogTitle>
            <DialogContent>
              <BottlingForm
                isPending={isPending}
                units={units}
                carbonationTypes={carbonationTypes}
                carbonationTypesLoading={carbonationTypesLoading}
              />
            </DialogContent>
            <DialogActions>
              <Button
                onClick={handleDeleteClick}
                color="error"
                disabled={isPending}
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </Button>
              <Button onClick={handleClose}>Cancel</Button>
              <Button
                type="submit"
                variant="contained"
                disabled={isPending || !methods.formState.isValid || !methods.formState.isDirty}
              >
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogActions>
          </Box>
        </FormProvider>
      </Dialog>

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete Bottling"
        description="Are you sure you want to delete this bottling record? This action cannot be undone."
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        isSubmitting={deleteMutation.isPending}
      />
    </>
  );
} 