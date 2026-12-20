import { validateInputs } from './validateInputs';
import { useForm, Controller } from 'react-hook-form';
import { Box, Typography, TextField, Stack, Alert, Chip } from '@mui/material';
import {
  refractometerCorrectionSchema,
  refractometerCorrectionDefaults,
  type RefractometerCorrectionData,
} from '../../schemas/refractometerCorrection';
import { CalculatorPageLayout } from '../../components/CalculatorPageLayout';

import { correctReading } from '@meadcorner/brewing/gravity';

export function RefractometerCorrectionCalculatorPage() {
  const methods = useForm<RefractometerCorrectionData>({
    defaultValues: refractometerCorrectionDefaults,
  });

  const { watch } = methods;
  const watchedValues = watch();
  const { isValid, errorFor } = validateInputs(refractometerCorrectionSchema, watchedValues);

  const result = isValid ? correctReading(watchedValues) : null;

  return (
    <CalculatorPageLayout
      title="Refractometer Correction Calculator"
      description="Calculate corrected gravity readings and ABV from refractometer measurements using the Novotný 2017 formula."
      formMethods={methods}
    >
      <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
        <Controller
          name="brixWRI_OG"
          control={methods.control}
          render={({ field }) => (
            <TextField
              {...field}
              fullWidth
              label="Original Refractometer Reading (°Bx)"
              placeholder="e.g., 23.5"
              error={!!errorFor(field.name)}
              helperText={errorFor(field.name)}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          )}
        />
        <Controller
          name="brixWRI_current"
          control={methods.control}
          render={({ field }) => (
            <TextField
              {...field}
              fullWidth
              label="Current Refractometer Reading (°Bx)"
              placeholder="e.g., 8.2"
              error={!!errorFor(field.name)}
              helperText={errorFor(field.name)}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          )}
        />
      </Box>

      <Controller
        name="correctionFactor"
        control={methods.control}
        render={({ field }) => (
          <TextField
            {...field}
            fullWidth
            label="Correction Factor"
            placeholder="1.04 for wort, 1.00-1.02 for mead"
            error={!!errorFor(field.name)}
            helperText={
              errorFor(field.name) || '1.04 for wort, 1.00-1.02 for mead, 1.00-1.02 for wine'
            }
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          />
        )}
      />

      {isValid && result ? (
        <Box
          sx={{
            py: 2,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="h5" gutterBottom sx={{ color: 'text.primary' }}>
            Results
          </Typography>

          <Stack spacing={2}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                Original Gravity (OG):
              </Typography>
              <Chip label={`${result.og.toFixed(3)} SG`} color="primary" variant="outlined" />
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                Corrected Final Gravity (FG):
              </Typography>
              <Chip label={`${result.fg.toFixed(3)} SG`} color="secondary" variant="outlined" />
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                ABV:
              </Typography>
              <Chip label={`${result.abv.toFixed(2)}%`} color="success" variant="outlined" />
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                Apparent Attenuation:
              </Typography>
              <Chip label={`${result.attenuation.toFixed(1)}%`} color="info" variant="outlined" />
            </Box>
          </Stack>
        </Box>
      ) : (
        <Alert severity="info">
          Enter valid refractometer readings and correction factor to calculate corrected gravity
          and ABV
        </Alert>
      )}

      <Box
        sx={{
          p: 2,
          backgroundColor: 'grey.50',
          borderRadius: 1,
          border: '1px solid',
          borderColor: 'grey.200',
        }}
      >
        <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 'bold' }}>
          About This Calculator
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          This calculator uses the Novotný 2017 formula to correct refractometer readings in the
          presence of alcohol. The correction factor accounts for the difference between wort/must
          and pure sugar solutions:
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Chip label="Wort: ~1.04" size="small" color="primary" variant="outlined" />
          <Chip label="Mead: 1.00-1.02" size="small" color="secondary" variant="outlined" />
          <Chip label="Wine: 1.00-1.02" size="small" color="info" variant="outlined" />
        </Stack>
      </Box>
    </CalculatorPageLayout>
  );
}
