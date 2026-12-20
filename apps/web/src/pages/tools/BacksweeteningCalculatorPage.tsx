import { decimal } from '@meadcorner/brewing/decimal';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Typography, TextField, Stack, Chip, Alert, MenuItem, Grid } from '@mui/material';
import {
  backsweeteningCalculatorSchema,
  backsweeteningCalculatorDefaults,
  type BacksweeteningCalculatorData,
} from '../../schemas/backsweeteningCalculator';
import { CalculatorPageLayout } from '../../components/CalculatorPageLayout';
import {
  useCalculatorVolumeUnits,
  useFillDefaultVolumeUnit,
} from '../../hooks/useCalculatorVolumeUnits';
import { UnitsLoadError } from '../../components/UnitsLoadError';
import { litersToGallons } from '../../utils/volumeUtils';

import {
  calculateHoneyNeeded,
  calculateNewABV,
  getSweetnessClassification,
  formatHoneyWeight,
  formatHoneyVolume,
} from '@meadcorner/brewing/backsweetening';

export function BacksweeteningCalculatorPage() {
  const { volumeUnits, preferredUnit, unitsError, retryUnits } = useCalculatorVolumeUnits();

  const methods = useForm<BacksweeteningCalculatorData>({
    defaultValues: {
      ...backsweeteningCalculatorDefaults,
      volumeUnitId: preferredUnit?.id,
    },
    resolver: zodResolver(backsweeteningCalculatorSchema),
    mode: 'onChange',
  });

  const { watch } = methods;
  const watchedValues = watch();

  const batchVolumeNum = decimal(watchedValues.batchVolume);
  const currentGravityNum = decimal(watchedValues.currentGravity);
  const desiredGravityNum = decimal(watchedValues.desiredFinalGravity);
  const currentABVNum = watchedValues.currentABV ? decimal(watchedValues.currentABV) : undefined;
  const selectedUnitId = watchedValues.volumeUnitId;

  const selectedUnit = volumeUnits.find((unit) => unit.id === selectedUnitId);

  useFillDefaultVolumeUnit(preferredUnit, selectedUnitId, (unit) => {
    methods.setValue('volumeUnitId', unit.id);
  });

  // Convert batch volume to gallons for calculations
  const batchVolumeGallons =
    selectedUnit?.key === 'liters' ? litersToGallons(batchVolumeNum) : batchVolumeNum;

  const isValid = !!selectedUnit && backsweeteningCalculatorSchema.safeParse(watchedValues).success;

  const results = isValid
    ? calculateHoneyNeeded(batchVolumeGallons, currentGravityNum, desiredGravityNum)
    : null;
  const sweetness = results ? getSweetnessClassification(results.newGravity) : null;
  const newABV =
    results && currentABVNum !== undefined && currentABVNum > 0
      ? calculateNewABV(currentABVNum, batchVolumeGallons, results.honeyVolumeGal)
      : undefined;
  const metric = selectedUnit?.key === 'liters';
  return (
    <CalculatorPageLayout
      title="Backsweetening Calculator"
      description="Calculate how much sweetener to add for desired sweetness level."
      formMethods={methods}
    >
      {unitsError && <UnitsLoadError onRetry={retryUnits} />}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Controller
            name="batchVolume"
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                fullWidth
                label="Batch Volume"
                placeholder="e.g., 5"
                error={!!error}
                helperText={error?.message}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Controller
            name="volumeUnitId"
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                value={field.value ?? ''}
                label="Volume Unit"
                select
                fullWidth
                error={!!error}
                helperText={error?.message}
              >
                {volumeUnits.map((unit) => (
                  <MenuItem key={unit.id} value={unit.id}>
                    {unit.name} ({unit.abbreviation})
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Controller
            name="currentGravity"
            rules={{ deps: 'desiredFinalGravity' }}
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                fullWidth
                label="Current Gravity (SG)"
                placeholder="e.g., 1.000"
                error={!!error}
                helperText={error?.message}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Controller
            name="desiredFinalGravity"
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                fullWidth
                label="Desired Final Gravity (SG)"
                placeholder="e.g., 1.020"
                error={!!error}
                helperText={error?.message}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
            )}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Controller
            name="currentABV"
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                fullWidth
                label="Current ABV (%)"
                placeholder="e.g., 12.5 (optional)"
                error={!!error}
                helperText={error?.message || 'Optional - for ABV calculation'}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
            )}
          />
        </Grid>
      </Grid>

      {isValid && results ? (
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
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Honey to Add:
              </Typography>
              <Typography variant="h6" color="primary" gutterBottom>
                {formatHoneyWeight(results.honeyWeightLbs, metric)} (
                {formatHoneyVolume(results.honeyVolumeGal, metric)})
              </Typography>
            </Box>

            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Expected Final Gravity:
              </Typography>
              <Typography variant="h6" color="text.primary" gutterBottom>
                {results.newGravity.toFixed(3)} SG
              </Typography>
            </Box>

            {newABV !== undefined && (
              <Box>
                <Typography variant="subtitle1" gutterBottom>
                  New ABV (diluted):
                </Typography>
                <Typography variant="h6" color="text.primary" gutterBottom>
                  {newABV.toFixed(2)}%
                  {currentABVNum && (
                    <Chip
                      label={`from ${currentABVNum.toFixed(2)}%`}
                      size="small"
                      variant="outlined"
                      sx={{ ml: 1, fontSize: '0.75rem' }}
                    />
                  )}
                </Typography>
              </Box>
            )}

            <Box>
              <Typography variant="subtitle1" component="span" sx={{ mr: 1 }}>
                Sweetness Level:
              </Typography>
              <Chip label={sweetness} color="primary" variant="outlined" />
            </Box>
          </Stack>
        </Box>
      ) : (
        <Alert severity="info">
          Enter your batch volume, current gravity, and desired final gravity to calculate how much
          honey to add for backsweetening. Optionally provide your current ABV to see the diluted
          alcohol content after backsweetening.
        </Alert>
      )}

      <Alert severity="info">
        <Typography variant="body2">
          <strong>Note:</strong> This calculation assumes honey with approximately 82% sugar
          content. Actual results may vary based on honey type and composition. Consider adding
          honey gradually and measuring gravity to achieve desired sweetness.
        </Typography>
      </Alert>
    </CalculatorPageLayout>
  );
}
