import { useFormContext, Controller } from 'react-hook-form';
import { Box, TextField, MenuItem } from '@mui/material';
import type { Ingredient } from '../../../../api/ingredients';
import type { Unit } from '../../../../api/units';
import type { CreateBatchIngredient, UpdateBatchIngredient } from '../../../../schemas/batchIngredients';

interface BatchIngredientFormProps {
  isPending: boolean;
  ingredients: Ingredient[];
  units: Unit[];
}

export function BatchIngredientForm({ isPending, ingredients, units }: BatchIngredientFormProps) {
  const { control, register, formState: { errors } } = useFormContext<CreateBatchIngredient | UpdateBatchIngredient>();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Controller
        name="ingredientId"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <TextField
            {...field}
            select
            label="Ingredient"
            error={!!error}
            helperText={error?.message}
            fullWidth
            disabled={isPending}
          >
            {ingredients.map((ingredient) => (
              <MenuItem key={ingredient.id} value={ingredient.id}>
                {ingredient.name}
              </MenuItem>
            ))}
          </TextField>
        )}
      />

      <Box sx={{ display: 'flex', gap: 2 }}>
        <TextField
          {...register('amount', { valueAsNumber: true })}
          label="Amount"
          type="number"
          error={!!errors.amount}
          helperText={errors.amount?.message}
          fullWidth
          disabled={isPending}
          slotProps={{ htmlInput: { min: 0, step: 0.01 } }}
        />

        <Controller
          name="unitId"
          control={control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              select
              label="Unit"
              error={!!error}
              helperText={error?.message}
              fullWidth
              disabled={isPending}
            >
              {units.map((unit) => (
                <MenuItem key={unit.id} value={unit.id}>
                  {unit.abbreviation}
                </MenuItem>
              ))}
            </TextField>
          )}
        />
      </Box>

      <Controller
        name="notes"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <TextField
            {...field}
            label="Notes (optional)"
            multiline
            rows={2}
            fullWidth
            disabled={isPending}
            error={!!error}
            helperText={error?.message}
            slotProps={{ htmlInput: { maxLength: 10000 } }}
          />
        )}
      />
    </Box>
  );
} 