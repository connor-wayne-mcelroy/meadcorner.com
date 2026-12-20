import Alert from '@mui/material/Alert';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box } from '@mui/material';
import {
  createTastingNoteSchema,
  type CreateTastingNote,
  tastingNoteDefaults,
} from '../../../../../schemas/tastingNotes';
import { useCreateTastingNote } from './useCreateTastingNote';
import { TastingNoteForm } from '../../components/TastingNoteForm';

interface CreateTastingNoteDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
}

export function CreateTastingNoteDialog({ open, onClose, batchId }: CreateTastingNoteDialogProps) {
  const methods = useForm<CreateTastingNote>({
    defaultValues: tastingNoteDefaults(),
    resolver: zodResolver(createTastingNoteSchema),
    mode: 'onChange',
  });

  const createTastingNoteMutation = useCreateTastingNote({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    },
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    createTastingNoteMutation.mutate(data);
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <FormProvider {...methods}>
        <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
          <DialogTitle>Add Tasting Note</DialogTitle>
          <DialogContent>
            {createTastingNoteMutation.isError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Couldn’t save this entry. Check your connection and try again.
              </Alert>
            )}
            <TastingNoteForm isPending={createTastingNoteMutation.isPending} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={
                createTastingNoteMutation.isPending ||
                !methods.formState.isValid ||
                !methods.formState.isDirty
              }
            >
              {createTastingNoteMutation.isPending ? 'Adding...' : 'Add'}
            </Button>
          </DialogActions>
        </Box>
      </FormProvider>
    </Dialog>
  );
}
