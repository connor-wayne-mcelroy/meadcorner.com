import Alert from '@mui/material/Alert';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box } from '@mui/material';
import { createNoteSchema, type CreateNote, noteDefaults } from '../../../../../schemas/notes';
import { useCreateNote } from './useCreateNote';
import { NoteForm } from '../../components/NoteForm';

interface CreateNoteDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
}

export function CreateNoteDialog({ open, onClose, batchId }: CreateNoteDialogProps) {
  const methods = useForm<CreateNote>({
    defaultValues: noteDefaults(),
    resolver: zodResolver(createNoteSchema),
    mode: 'onChange',
  });

  const createNoteMutation = useCreateNote({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    },
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    createNoteMutation.mutate(data);
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <FormProvider {...methods}>
        <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
          <DialogTitle>Add Note</DialogTitle>
          <DialogContent>
            {createNoteMutation.isError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Couldn’t save this entry. Check your connection and try again.
              </Alert>
            )}
            <NoteForm isPending={createNoteMutation.isPending} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={
                createNoteMutation.isPending ||
                !methods.formState.isValid ||
                !methods.formState.isDirty
              }
            >
              {createNoteMutation.isPending ? 'Adding...' : 'Add'}
            </Button>
          </DialogActions>
        </Box>
      </FormProvider>
    </Dialog>
  );
}
