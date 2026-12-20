import { useForm, FormProvider, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Stack, Alert, FormControl, InputLabel, Select, MenuItem, Box } from '@mui/material';
import { createIngredientSchema, ingredientDefaults, type CreateIngredient } from '../../schemas/ingredients';
import { updateIngredientSchema, type UpdateIngredient } from '../../schemas/ingredients';
import type { Ingredient } from '../../api/ingredients';
import type { IngredientCategory } from '../../api/ingredientCategories';

interface IngredientDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateIngredient | UpdateIngredient) => void;
  onDelete?: (id: number) => void;
  categories?: IngredientCategory[];
  isEditing: boolean;
  isCanonical?: boolean;
  isSubmitting: boolean;
  isDeleting?: boolean;
  ingredient?: Ingredient; // For editing mode
}

export function IngredientDialog({
  open,
  onClose,
  onSubmit,
  onDelete,
  categories,
  isEditing,
  isCanonical,
  isSubmitting,
  isDeleting = false,
  ingredient
}: IngredientDialogProps) {
  const methods = useForm<CreateIngredient | UpdateIngredient>({
    defaultValues: isEditing && ingredient 
      ? {
          name: ingredient.name,
          categoryId: ingredient.categoryId,
          description: ingredient.description || '',
        }
      : ingredientDefaults,
    resolver: zodResolver(isEditing ? updateIngredientSchema : createIngredientSchema),
    mode: 'onChange',
  });

  const handleSubmit = (data: CreateIngredient | UpdateIngredient) => {
    onSubmit(data);
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <FormProvider {...methods}>
        <Box component="form" onSubmit={methods.handleSubmit(handleSubmit)}>
          <DialogTitle>
            {isEditing ? 'Edit Ingredient' : 'Add New Ingredient'}
          </DialogTitle>
          <DialogContent>
            {isEditing && isCanonical && (
              <Alert severity="info" sx={{ mb: 2 }}>
                You are editing a canonical ingredient. This will create a new custom copy for you.
              </Alert>
            )}
            <Stack spacing={3} sx={{ mt: 1 }}>
              <Controller
                name="name"
                control={methods.control}
                render={({ field, fieldState: { error } }) => (
                  <TextField
                    {...field}
                    label="Name"
                    required
                    fullWidth
                    disabled={isSubmitting}
                    error={!!error}
                    helperText={error?.message}
                    slotProps={{ htmlInput: { maxLength: 255 } }}
                  />
                )}
              />
              
              <Controller
                name="categoryId"
                control={methods.control}
                render={({ field, fieldState: { error } }) => (
                  <FormControl fullWidth required error={!!error}>
                    <InputLabel>Category</InputLabel>
                    <Select
                      {...field}
                      label="Category"
                      disabled={isSubmitting}
                    >
                      {categories?.map(category => (
                        <MenuItem key={category.id} value={category.id}>
                          {category.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              />
              
              <Controller
                name="description"
                control={methods.control}
                render={({ field, fieldState: { error } }) => (
                  <TextField
                    {...field}
                    label="Description"
                    multiline
                    rows={3}
                    fullWidth
                    disabled={isSubmitting}
                    error={!!error}
                    helperText={error?.message}
                    slotProps={{ htmlInput: { maxLength: 5000 } }}
                  />
                )}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            {isEditing && onDelete && ingredient && !isCanonical && (
              <Button
                onClick={() => {
                  onDelete(ingredient.id);
                  handleClose();
                }}
                color="error"
                disabled={isSubmitting || isDeleting}
                sx={{ mr: 'auto' }}
              >
                Delete
              </Button>
            )}
            <Button onClick={handleClose} disabled={isSubmitting || isDeleting}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={isSubmitting || isDeleting || !methods.formState.isValid || !methods.formState.isDirty}
            >
              {isEditing ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </Box>
      </FormProvider>
    </Dialog>
  );
} 
