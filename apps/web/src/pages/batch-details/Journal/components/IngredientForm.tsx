import { useFormContext, Controller } from 'react-hook-form';
import { Box, Button, TextField, MenuItem } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import AddIcon from '@mui/icons-material/Add';
import dayjs from 'dayjs';
import type { Ingredient } from '../../../../api/ingredients';
import type { Unit } from '../../../../api/units';
import type { CreateNutrientAddition } from '../../../../schemas/nutrientAdditions';

interface IngredientFormProps {
  isPending: boolean;
  ingredients: Ingredient[];
  units: Unit[];
  onCreateIngredient?: () => void;
}

export function IngredientForm({ isPending, ingredients, units, onCreateIngredient }: IngredientFormProps) {
  const { control, register, formState: { errors } } = useFormContext<CreateNutrientAddition>();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5 }}>
        <Controller
          name="ingredientId"
          control={control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              select
              label="Nutrient"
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
        {onCreateIngredient && (
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={onCreateIngredient}
            disabled={isPending}
            sx={{
              minHeight: 56,
              whiteSpace: 'nowrap',
              alignSelf: { xs: 'stretch', sm: 'flex-start' },
            }}
          >
            Create New
          </Button>
        )}
      </Box>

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
                  {unit.name}
                </MenuItem>
              ))}
            </TextField>
          )}
        />
      </Box>

      <Controller
        name="date"
        control={control}
        render={({ field, fieldState: { error } }) => (
          <DatePicker
            label="Date"
            value={dayjs(field.value)}
            onChange={(date: dayjs.Dayjs | null) => field.onChange(date?.toISOString() ?? '')}
            disabled={isPending}
            slotProps={{
              textField: {
                fullWidth: true,
                error: !!error,
                helperText: error?.message,
              },
            }}
          />
        )}
      />

      <Controller
        name="note"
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
