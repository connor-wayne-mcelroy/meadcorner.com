import Alert from '@mui/material/Alert';
import { DialogContent, DialogActions, Button } from '@mui/material';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createBatchSchema, type CreateMeadBatch } from '../../../schemas/batch';
import { BatchForm } from '../../../components/BatchForm';
import { useCreateBatch } from './useCreateBatch';
import { useNavigate } from 'react-router-dom';

interface CreateBatchFormProps {
  defaults: CreateMeadBatch;
  onClose: () => void;
}

export function CreateBatchForm({ defaults, onClose }: CreateBatchFormProps) {
  const navigate = useNavigate();

  const createBatch = useCreateBatch({
    onSuccess: (b) => {
      onClose(); // This will close the dialog
      navigate(`/batches/${b.id}`);
    },
  });

  const methods = useForm<CreateMeadBatch>({
    defaultValues: defaults,
    resolver: zodResolver(createBatchSchema),
    mode: 'onChange',
  });

  const { isDirty, isValid } = methods.formState;

  const handleSubmit = methods.handleSubmit((data) => createBatch.mutate(data));

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit}>
        <DialogContent>
          {createBatch.isError && (
            <Alert severity="error">Couldn’t create the batch. Your edits are still here.</Alert>
          )}
          <BatchForm isPending={createBatch.isPending} />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={createBatch.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={createBatch.isPending || !isDirty || !isValid}
          >
            {createBatch.isPending ? 'Creating...' : 'Create Batch'}
          </Button>
        </DialogActions>
      </form>
    </FormProvider>
  );
}
