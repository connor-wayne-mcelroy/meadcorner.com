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
import { useQuery } from '@tanstack/react-query';
import { getIngredients } from '../../../../../api/ingredients';
import type { Ingredient } from '../../../../../api/ingredients';
import type { Unit } from '../../../../../api/units';
import { updateBatchIngredientSchema, type UpdateBatchIngredient } from '../../../../../schemas/batchIngredients';
import type { BatchIngredient } from '../../../../../api/batchIngredients';
import { BatchIngredientForm } from '../BatchIngredientForm';
import { useUpdateBatchIngredient } from './useUpdateBatchIngredient';
import { useDeleteBatchIngredients } from './useDeleteBatchIngredients';
import { ConfirmDialog } from '../../../../../components/ConfirmDialog';

interface UpdateBatchIngredientDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  units: Unit[];
  batchIngredient: BatchIngredient;
}

export function UpdateBatchIngredientDialog({
  open,
  onClose,
  batchId,
  units,
  batchIngredient,
}: UpdateBatchIngredientDialogProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const { data: ingredients = [] } = useQuery<Ingredient[]>({
    queryKey: ['ingredients'],
    queryFn: () => getIngredients(),
  });

  const methods = useForm<UpdateBatchIngredient>({
    defaultValues: batchIngredient,
    resolver: zodResolver(updateBatchIngredientSchema),
    mode: 'onChange',
  });

  useEffect(() => {
    methods.reset({
      ingredientId: batchIngredient.ingredientId,
      amount: batchIngredient.amount,
      unitId: batchIngredient.unitId,
      notes: batchIngredient.notes || '',
    });
  }, [batchIngredient, methods]);

  const updateBatchIngredientMutation = useUpdateBatchIngredient({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    }
  });

  const deleteBatchIngredientMutation = useDeleteBatchIngredients({
    batchId,
    onSuccess: () => {
      setShowDeleteConfirm(false);
      methods.reset();
      onClose();
    }
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    updateBatchIngredientMutation.mutate({
      batchIngredientId: batchIngredient.id,
      data,
    });
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = () => {
    deleteBatchIngredientMutation.mutate(batchIngredient.id);
  };

  const handleClose = () => {
    setShowDeleteConfirm(false);
    methods.reset();
    onClose();
  };

  const isPending = updateBatchIngredientMutation.isPending || deleteBatchIngredientMutation.isPending;

  return (
    <>
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <FormProvider {...methods}>
          <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
            <DialogTitle>Edit Recipe Ingredient</DialogTitle>
            <DialogContent>
              <Box sx={{ pt: 2 }}>
                <BatchIngredientForm
                  isPending={isPending}
                  ingredients={ingredients}
                  units={units}
                />
              </Box>
            </DialogContent>
            <DialogActions>
              <Button
                onClick={handleDeleteClick}
                color="error"
                disabled={isPending}
              >
                {deleteBatchIngredientMutation.isPending ? 'Deleting...' : 'Delete'}
              </Button>
              <Button onClick={handleClose}>Cancel</Button>
              <Button
                variant="contained"
                type="submit"
                disabled={isPending || !methods.formState.isValid || !methods.formState.isDirty}
              >
                {updateBatchIngredientMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogActions>
          </Box>
        </FormProvider>
      </Dialog>

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete Recipe Ingredient"
        description="Are you sure you want to delete this ingredient from your recipe? This action cannot be undone."
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        isSubmitting={deleteBatchIngredientMutation.isPending}
      />
    </>
  );
}

