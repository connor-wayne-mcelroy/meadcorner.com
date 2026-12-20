import { decimal } from '@meadcorner/brewing/decimal';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, TextField } from '@mui/material';
import {
  brixCalculatorSchema,
  brixCalculatorDefaults,
  type BrixCalculatorData,
} from '../../schemas/brixCalculator';
import { CalculatorPageLayout } from '../../components/CalculatorPageLayout';

import { brixToGravity as brixToSG, gravityToBrix as sgToBrix } from '@meadcorner/brewing/gravity';

export function BrixCalculatorPage() {
  const methods = useForm<BrixCalculatorData>({
    defaultValues: brixCalculatorDefaults,
    resolver: zodResolver(brixCalculatorSchema),
    mode: 'onChange',
  });

  const { setValue } = methods;

  const handleBrixChange = (value: string) => {
    if (value === '' || /^\d*[.,]?\d*$/.test(value)) {
      setValue('brix', value);
      const num = decimal(value);
      if (!isNaN(num)) {
        setValue('sg', brixToSG(num).toFixed(3));
      } else {
        setValue('sg', '');
      }
    }
  };

  const handleSGChange = (value: string) => {
    if (value === '' || /^\d*[.,]?\d*$/.test(value)) {
      setValue('sg', value);
      const num = decimal(value);
      if (!isNaN(num)) {
        setValue('brix', sgToBrix(num).toFixed(1));
      } else {
        setValue('brix', '');
      }
    }
  };

  return (
    <CalculatorPageLayout
      title="Brix Calculator"
      description="Convert between Brix and Specific Gravity measurements."
      formMethods={methods}
    >
      <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
        <Controller
          name="brix"
          control={methods.control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              fullWidth
              label="Brix (°Bx)"
              placeholder="e.g., 23.5"
              error={!!error}
              helperText={error?.message}
              onChange={(e) => {
                field.onChange(e);
                handleBrixChange(e.target.value);
              }}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          )}
        />
        <Controller
          name="sg"
          control={methods.control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              fullWidth
              label="Specific Gravity"
              placeholder="e.g., 1.100"
              error={!!error}
              helperText={error?.message}
              onChange={(e) => {
                field.onChange(e);
                handleSGChange(e.target.value);
              }}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          )}
        />
      </Box>
    </CalculatorPageLayout>
  );
}
