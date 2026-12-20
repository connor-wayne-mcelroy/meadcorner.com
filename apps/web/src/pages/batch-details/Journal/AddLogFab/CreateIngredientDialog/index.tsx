import Alert from '@mui/material/Alert';
import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box } from '@mui/material';
import { useAddIngredient } from './useAddIngredient';
import type { Unit } from '../../../../../api/units';
import type { CreateIngredient, UpdateIngredient } from '../../../../../schemas/ingredients';
import {
  createNutrientAdditionSchema,
  type CreateNutrientAddition,
  nutrientAdditionDefaults,
} from '../../../../../schemas/nutrientAdditions';
import { IngredientForm } from '../../components/IngredientForm';
import { useIngredients } from '../../../useIngredients';
import { IngredientDialog } from '../../../../ingredients/IngredientDialog';
import { useCreateIngredient } from '../../../../ingredients/hooks/useCreateIngredient';
import { useIngredientCategories } from '../../../../ingredients/hooks/useIngredientCategories';

interface CreateIngredientDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  units: Unit[];
}

export function CreateIngredientDialog({
  open,
  onClose,
  batchId,
  units,
}: CreateIngredientDialogProps) {
  const [createIngredientDialogOpen, setCreateIngredientDialogOpen] = useState(false);
  const { data: ingredients = [] } = useIngredients();
  const { data: categories = [] } = useIngredientCategories();

  const methods = useForm<CreateNutrientAddition>({
    defaultValues: nutrientAdditionDefaults(),
    resolver: zodResolver(createNutrientAdditionSchema),
    mode: 'onChange',
  });

  const createIngredientMutation = useCreateIngredient();

  const addIngredientMutation = useAddIngredient({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    },
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    addIngredientMutation.mutate(data);
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  const handleCreateIngredient = (data: CreateIngredient | UpdateIngredient) => {
    createIngredientMutation.mutate(data as CreateIngredient, {
      onSuccess: (ingredient) => {
        methods.setValue('ingredientId', ingredient.id, {
          shouldDirty: true,
          shouldValidate: true,
        });
        setCreateIngredientDialogOpen(false);
      },
    });
  };

  return (
    <>
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <FormProvider {...methods}>
          <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
            <DialogTitle>Add Ingredient</DialogTitle>
            <DialogContent>
              {addIngredientMutation.isError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  Couldn’t save this entry. Check your connection and try again.
                </Alert>
              )}
              <Box sx={{ pt: 2 }}>
                <IngredientForm
                  isPending={addIngredientMutation.isPending}
                  ingredients={ingredients}
                  units={units}
                  onCreateIngredient={() => setCreateIngredientDialogOpen(true)}
                />
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleClose}>Cancel</Button>
              <Button
                variant="contained"
                type="submit"
                disabled={
                  addIngredientMutation.isPending ||
                  !methods.formState.isValid ||
                  !methods.formState.isDirty
                }
              >
                {addIngredientMutation.isPending ? 'Adding...' : 'Add'}
              </Button>
            </DialogActions>
          </Box>
        </FormProvider>
      </Dialog>

      {createIngredientDialogOpen && (
        <IngredientDialog
          open={createIngredientDialogOpen}
          onClose={() => setCreateIngredientDialogOpen(false)}
          onSubmit={handleCreateIngredient}
          categories={categories}
          isEditing={false}
          isSubmitting={createIngredientMutation.isPending}
        />
      )}
    </>
  );
}
