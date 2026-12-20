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
import { updateNoteSchema, type UpdateNote } from '../../../../../schemas/notes';
import type { Note } from '../../../../../api/notes';
import { useUpdateNote } from './useUpdateNote';
import { useDeleteNote } from './useDeleteNote';
import { NoteForm } from '../../components/NoteForm';
import { ConfirmDialog } from '../../../../../components/ConfirmDialog';

interface UpdateNoteDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  note: Note;
}

export function UpdateNoteDialog({
  open,
  onClose,
  batchId,
  note,
}: UpdateNoteDialogProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const methods = useForm<UpdateNote>({
    defaultValues: note,
    resolver: zodResolver(updateNoteSchema),
    mode: 'onChange',
  });

  useEffect(() => {
    methods.reset({
      title: note.title || '',
      content: note.content,
      date: note.date,
    });
  }, [note, methods]);

  const updateNoteMutation = useUpdateNote({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    }
  });
  const deleteNoteMutation = useDeleteNote({
    batchId,
    onSuccess: () => {
      setShowDeleteConfirm(false);
      methods.reset();
      onClose();
    }
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    updateNoteMutation.mutate({
      noteId: note.id,
      data,
    });
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = () => {
    deleteNoteMutation.mutate(note.id);
  };

  const handleClose = () => {
    setShowDeleteConfirm(false);
    methods.reset();
    onClose();
  };

  const isPending = updateNoteMutation.isPending || deleteNoteMutation.isPending;

  return (
    <>
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <FormProvider {...methods}>
          <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
            <DialogTitle>Edit Note</DialogTitle>
            <DialogContent>
              <NoteForm isPending={isPending} />
            </DialogContent>
            <DialogActions>
              <Button
                onClick={handleDeleteClick}
                color="error"
                disabled={isPending}
              >
                {deleteNoteMutation.isPending ? 'Deleting...' : 'Delete'}
              </Button>
              <Button onClick={handleClose}>Cancel</Button>
              <Button
                type="submit"
                variant="contained"
                disabled={isPending || !methods.formState.isValid || !methods.formState.isDirty}
              >
                {updateNoteMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogActions>
          </Box>
        </FormProvider>
      </Dialog>

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete Note"
        description="Are you sure you want to delete this note? This action cannot be undone."
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        isSubmitting={deleteNoteMutation.isPending}
      />
    </>
  );
}
