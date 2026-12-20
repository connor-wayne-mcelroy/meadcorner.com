import Alert from '@mui/material/Alert';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box } from '@mui/material';
import type { Unit } from '../../../../../api/units';
import {
  createBottlingSchema,
  type CreateBottling,
  bottlingDefaults,
} from '../../../../../schemas/bottlings';
import { useCarbonationTypes } from '../../useCarbonationTypes';
import { useCreateBottling } from './useCreateBottling';
import { BottlingForm } from '../../components/BottlingForm';

interface CreateBottlingDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  units: Unit[];
}

export function CreateBottlingDialog({ open, onClose, batchId, units }: CreateBottlingDialogProps) {
  const { data: carbonationTypes = [], isLoading: carbonationTypesLoading } = useCarbonationTypes();

  const methods = useForm<CreateBottling>({
    defaultValues: bottlingDefaults(),
    resolver: zodResolver(createBottlingSchema),
    mode: 'onChange',
  });

  const createMutation = useCreateBottling({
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
          <DialogTitle>Log Bottling</DialogTitle>
          <DialogContent>
            {createMutation.isError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Couldn’t save this entry. Check your connection and try again.
              </Alert>
            )}
            <BottlingForm
              isPending={createMutation.isPending}
              units={units}
              carbonationTypes={carbonationTypes}
              carbonationTypesLoading={carbonationTypesLoading}
            />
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
              {createMutation.isPending ? 'Adding...' : 'Add Bottling'}
            </Button>
          </DialogActions>
        </Box>
      </FormProvider>
    </Dialog>
  );
}
