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
import { useQuery } from '@tanstack/react-query';
import { getIngredients } from '../../../../../api/ingredients';
import type { Ingredient } from '../../../../../api/ingredients';
import type { Unit } from '../../../../../api/units';
import { createBatchIngredientSchema, type CreateBatchIngredient, batchIngredientDefaults } from '../../../../../schemas/batchIngredients';
import { BatchIngredientForm } from '../BatchIngredientForm';
import { useCreateBatchIngredient } from './useCreateBatchIngredient';

interface CreateBatchIngredientDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  units: Unit[];
}

export function CreateBatchIngredientDialog({
  open,
  onClose,
  batchId,
  units,
}: CreateBatchIngredientDialogProps) {
  const { data: ingredients = [] } = useQuery<Ingredient[]>({
    queryKey: ['ingredients'],
    queryFn: () => getIngredients(),
  });

  const methods = useForm<CreateBatchIngredient>({
    defaultValues: batchIngredientDefaults,
    resolver: zodResolver(createBatchIngredientSchema),
    mode: 'onChange',
  });

  const createBatchIngredientMutation = useCreateBatchIngredient({ batchId });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    createBatchIngredientMutation.mutate(data, {
      onSuccess: () => {
        methods.reset();
        onClose();
      }
    });
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <FormProvider {...methods}>
        <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
          <DialogTitle>Add to Shopping List</DialogTitle>
          <DialogContent>
            <Box sx={{ pt: 2 }}>
              <BatchIngredientForm
                isPending={createBatchIngredientMutation.isPending}
                ingredients={ingredients}
                units={units}
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button
              variant="contained"
              type="submit"
              disabled={createBatchIngredientMutation.isPending || !methods.formState.isValid || !methods.formState.isDirty}
            >
              {createBatchIngredientMutation.isPending ? 'Adding...' : 'Add'}
            </Button>
          </DialogActions>
        </Box>
      </FormProvider>
    </Dialog>
  );
}

