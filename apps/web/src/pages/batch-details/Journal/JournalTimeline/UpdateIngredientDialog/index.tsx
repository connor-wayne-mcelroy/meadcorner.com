import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import type { Unit } from '../../../../../api/units';
import { updateNutrientAdditionSchema, type UpdateNutrientAddition } from '../../../../../schemas/nutrientAdditions';
import type { NutrientAddition } from '../../../../../api/nutrientAdditions';
import type { Ingredient } from '../../../../../api/ingredients';
import { getIngredients } from '../../../../../api/ingredients';
import { useUpdateIngredient } from './useUpdateIngredient';
import { useDeleteIngredient } from './useDeleteIngredient';
import { IngredientForm } from '../../components/IngredientForm';
import { ConfirmDialog } from '../../../../../components/ConfirmDialog';

interface UpdateIngredientDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  units: Unit[];
  addition: NutrientAddition;
}

export function UpdateIngredientDialog({
  open,
  onClose,
  batchId,
  units,
  addition,
}: UpdateIngredientDialogProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const { data: ingredients = [] } = useQuery<Ingredient[]>({
    queryKey: ['ingredients', 'nutrient'],
    queryFn: () => getIngredients(),
  });

  const methods = useForm<UpdateNutrientAddition>({
    defaultValues: addition,
    resolver: zodResolver(updateNutrientAdditionSchema),
    mode: 'onChange',
  });

  useEffect(() => {
    methods.reset(addition);
  }, [addition]);

  const updateIngredientMutation = useUpdateIngredient({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    }
  });
  const deleteIngredientMutation = useDeleteIngredient({
    batchId,
    onSuccess: () => {
      setShowDeleteConfirm(false);
      methods.reset();
      onClose();
    }
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    const selectedIngredient = ingredients.find(i => i.id === data.ingredientId);
    const selectedUnit = units.find(u => u.id === data.unitId);

    const submitData = {
      ...data,
      ingredientName: selectedIngredient?.name || '',
      unitName: selectedUnit?.name || '',
    };

    updateIngredientMutation.mutate({
      additionId: addition.id,
      data: submitData,
    });
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = () => {
    deleteIngredientMutation.mutate(addition.id);
  };

  const handleClose = () => {
    setShowDeleteConfirm(false);
    methods.reset();
    onClose();
  };

  const isPending = updateIngredientMutation.isPending || deleteIngredientMutation.isPending;

  return (
    <>
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <FormProvider {...methods}>
          <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
            <DialogTitle>Edit Ingredient Addition</DialogTitle>
            <DialogContent>
              <Box sx={{ pt: 2 }}>
                <IngredientForm
                  isPending={isPending}
                  ingredients={ingredients}
                  units={units}
                />
                <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
                  When was this added?
                </Typography>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button
                onClick={handleDeleteClick}
                color="error"
                disabled={isPending}
              >
                {deleteIngredientMutation.isPending ? 'Deleting...' : 'Delete'}
              </Button>
              <Button onClick={handleClose}>Cancel</Button>
              <Button
                variant="contained"
                type="submit"
                disabled={isPending || !methods.formState.isValid || !methods.formState.isDirty}
              >
                {updateIngredientMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogActions>
          </Box>
        </FormProvider>
      </Dialog>

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete Ingredient Addition"
        description="Are you sure you want to delete this ingredient addition? This action cannot be undone."
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        isSubmitting={deleteIngredientMutation.isPending}
      />
    </>
  );
} 