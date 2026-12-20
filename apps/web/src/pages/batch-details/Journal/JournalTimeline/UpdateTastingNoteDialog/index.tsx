import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
} from '@mui/material';
import { updateTastingNoteSchema, type UpdateTastingNote } from '../../../../../schemas/tastingNotes';
import type { TastingNote } from '../../../../../api/tastingNotes';
import { useUpdateTastingNote } from './useUpdateTastingNote';
import { useDeleteTastingNote } from './useDeleteTastingNote';
import { TastingNoteForm } from '../../components/TastingNoteForm';
import { ConfirmDialog } from '../../../../../components/ConfirmDialog';

interface UpdateTastingNoteDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  note: TastingNote;
}

export function UpdateTastingNoteDialog({
  open,
  onClose,
  batchId,
  note,
}: UpdateTastingNoteDialogProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const methods = useForm<UpdateTastingNote>({
    defaultValues: {
      date: note.date,
      rating: note.rating,
      notes: note.notes ?? undefined,
    },
    resolver: zodResolver(updateTastingNoteSchema),
    mode: 'onChange',
  });

  useEffect(() => {
    methods.reset({
      date: note.date,
      rating: note.rating,
      notes: note.notes || '',
    });
  }, [note, methods]);

  const updateTastingNoteMutation = useUpdateTastingNote({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    }
  });
  const deleteTastingNoteMutation = useDeleteTastingNote({
    batchId,
    onSuccess: () => {
      setShowDeleteConfirm(false);
      methods.reset();
      onClose();
    }
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    updateTastingNoteMutation.mutate({
      noteId: note.id,
      data,
    });
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = () => {
    deleteTastingNoteMutation.mutate(note.id);
  };

  const handleClose = () => {
    setShowDeleteConfirm(false);
    methods.reset();
    onClose();
  };

  const isPending = updateTastingNoteMutation.isPending || deleteTastingNoteMutation.isPending;

  return (
    <>
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <FormProvider {...methods}>
          <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
            <DialogTitle>Edit Tasting Note</DialogTitle>
            <DialogContent>
              <TastingNoteForm isPending={isPending} />
            </DialogContent>
            <DialogActions>
              <Button
                onClick={handleDeleteClick}
                color="error"
                disabled={isPending}
              >
                {deleteTastingNoteMutation.isPending ? 'Deleting...' : 'Delete'}
              </Button>
              <Button onClick={handleClose}>Cancel</Button>
              <Button
                type="submit"
                variant="contained"
                disabled={isPending || !methods.formState.isValid || !methods.formState.isDirty}
              >
                {updateTastingNoteMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogActions>
          </Box>
        </FormProvider>
      </Dialog>

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete Tasting Note"
        description="Are you sure you want to delete this tasting note? This action cannot be undone."
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        isSubmitting={deleteTastingNoteMutation.isPending}
      />
    </>
  );
} 