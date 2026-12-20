import { validateInputs } from './validateInputs';
import { decimal } from '@meadcorner/brewing/decimal';
import { useForm, Controller } from 'react-hook-form';
import { Box, Typography, TextField, Chip, Alert } from '@mui/material';
import {
  abvCalculatorSchema,
  abvCalculatorDefaults,
  type ABVCalculatorData,
} from '../../schemas/abvCalculator';
import { CalculatorPageLayout } from '../../components/CalculatorPageLayout';

import { calculateABV, sweetness as getSweetnessClassification } from '@meadcorner/brewing/gravity';

export function ABVCalculatorPage() {
  const methods = useForm<ABVCalculatorData>({
    defaultValues: abvCalculatorDefaults,
  });

  const { watch } = methods;
  const watchedValues = watch();
  const { isValid, errorFor } = validateInputs(abvCalculatorSchema, watchedValues);

  const ogNum = decimal(watchedValues.og);
  const fgNum = decimal(watchedValues.fg);

  const abv = isValid ? calculateABV(ogNum, fgNum) : null;
  const sweetness = isValid ? getSweetnessClassification(fgNum) : null;

  return (
    <CalculatorPageLayout
      title="ABV Calculator"
      description="Calculate alcohol by volume and sweetness level from gravity readings."
      formMethods={methods}
    >
      <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
        <Controller
          name="og"
          control={methods.control}
          render={({ field }) => (
            <TextField
              {...field}
              fullWidth
              label="Original Gravity (OG)"
              placeholder="e.g., 1.100"
              error={!!errorFor(field.name)}
              helperText={errorFor(field.name)}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          )}
        />
        <Controller
          name="fg"
          control={methods.control}
          render={({ field }) => (
            <TextField
              {...field}
              fullWidth
              label="Final Gravity (FG)"
              placeholder="e.g., 1.010"
              error={!!errorFor(field.name)}
              helperText={errorFor(field.name)}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          )}
        />
      </Box>

      {isValid && abv !== null ? (
        <Box
          sx={{
            py: 2,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="h5" gutterBottom sx={{ color: 'text.primary' }}>
            Estimated ABV: {abv.toFixed(2)}%
          </Typography>
          <Box sx={{ mt: 1 }}>
            <Typography variant="subtitle1" component="span" sx={{ mr: 1 }}>
              Sweetness:
            </Typography>
            <Chip label={sweetness} color="primary" variant="outlined" />
          </Box>
        </Box>
      ) : (
        <Alert severity="info">Enter valid OG and FG values to calculate ABV and sweetness</Alert>
      )}
    </CalculatorPageLayout>
  );
}
