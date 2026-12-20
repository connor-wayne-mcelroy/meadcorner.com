import { useCalculation } from '../../hooks/useCalculation';
import { decimal } from '@meadcorner/brewing/decimal';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Typography, TextField, Alert, Grid, Button } from '@mui/material';
import {
  ogCalculatorSchema,
  ogCalculatorDefaults,
  type OGCalculatorData,
  type OGResult,
} from '../../schemas/ogCalculator';
import {
  useCalculatorVolumeUnits,
  useFillDefaultVolumeUnit,
} from '../../hooks/useCalculatorVolumeUnits';
import { UnitsLoadError } from '../../components/UnitsLoadError';
import { useRef } from 'react';
import { CalculatorPageLayout } from '../../components/CalculatorPageLayout';
import { UnitToggleGroup } from '../../components/UnitToggleGroup';

import { estimateGravity } from '@meadcorner/brewing/gravity';

export function OGCalculatorPage() {
  const { volumeUnits, preferredUnit, unitsError, retryUnits } = useCalculatorVolumeUnits();

  // Determine default weight unit based on volume unit preference
  const defaultWeightUnit = preferredUnit?.key === 'liters' ? 'kg' : 'lbs';

  const methods = useForm<OGCalculatorData>({
    resolver: zodResolver(ogCalculatorSchema),
    defaultValues: {
      ...ogCalculatorDefaults,
      weightUnit: defaultWeightUnit,
      volumeUnitId: preferredUnit?.id,
    },
    mode: 'onBlur',
  });

  const { watch, handleSubmit } = methods;
  const [result, setResult] = useCalculation<OGCalculatorData, OGResult>(watch);
  const watchedValues = watch();

  const honeyWeightNum = decimal(watchedValues.honeyWeight);
  const waterVolumeNum = decimal(watchedValues.waterVolume);
  const watchedWeightUnit = watchedValues.weightUnit;
  const watchedVolumeUnitId = watchedValues.volumeUnitId;

  const volumeUnit = volumeUnits.find((unit) => unit.id === watchedVolumeUnitId);

  // The default units can arrive after the first render and switch the
  // labels (lbs/gal to kg/L for a metric profile). Hold unit-labelled amounts
  // until then, so nothing typed under one unit is read as another.
  const amountsDisabled = !volumeUnit;

  const weightUnitChosen = useRef(false);
  useFillDefaultVolumeUnit(preferredUnit, watchedVolumeUnitId, (unit) => {
    methods.setValue('volumeUnitId', unit.id);
    // Follow the volume system unless the visitor already picked a weight unit.
    if (!weightUnitChosen.current) {
      methods.setValue('weightUnit', unit.key === 'liters' ? 'kg' : 'lbs');
    }
  });

  const formIsValid =
    !!volumeUnit &&
    !isNaN(honeyWeightNum) &&
    !isNaN(waterVolumeNum) &&
    honeyWeightNum > 0 &&
    waterVolumeNum > 0;

  const onSubmit = () => {
    if (!formIsValid) return;

    const { og, brix, potentialAbv } = estimateGravity({
      ...watchedValues,
      volumeUnit: volumeUnit?.key === 'liters' ? 'L' : 'gal',
    });
    setResult({ originalGravity: og, brix, potentialABV: potentialAbv });
  };

  const clearResult = () => {
    methods.reset({
      ...ogCalculatorDefaults,
      weightUnit: defaultWeightUnit,
      volumeUnitId: preferredUnit?.id,
    });
    setResult(null);
  };

  return (
    <CalculatorPageLayout
      title="Original Gravity Estimator"
      description="Estimate the original gravity (OG) of your mead based on honey weight and water volume."
      formMethods={methods}
    >
      {unitsError && <UnitsLoadError onRetry={retryUnits} />}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12 }}>
          <Controller
            name="honeyWeight"
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                fullWidth
                label={`Honey Weight (${watchedWeightUnit})`}
                disabled={amountsDisabled}
                placeholder="e.g., 3.5"
                error={!!error}
                helperText={error?.message}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
            )}
          />
          <UnitToggleGroup
            label="Honey weight unit"
            options={[
              { value: 'lbs', label: 'lbs' },
              { value: 'kg', label: 'kg' },
            ]}
            value={watchedWeightUnit}
            onChange={(unit) => {
              weightUnitChosen.current = true;
              methods.setValue('weightUnit', unit);
            }}
          />
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Controller
            name="waterVolume"
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                fullWidth
                label={`Water Volume (${volumeUnit?.abbreviation || 'gal'})`}
                disabled={amountsDisabled}
                placeholder="e.g., 5"
                error={!!error}
                helperText={error?.message}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
            )}
          />
          {volumeUnits.length > 0 && (
            <UnitToggleGroup
              label="Water volume unit"
              options={volumeUnits.map((unit) => ({ value: unit.id, label: unit.abbreviation }))}
              value={watchedVolumeUnitId}
              onChange={(id) => methods.setValue('volumeUnitId', id)}
            />
          )}
        </Grid>
      </Grid>

      <Button
        variant="contained"
        onClick={handleSubmit(onSubmit)}
        disabled={!formIsValid}
        size="large"
        sx={{ mt: 2 }}
      >
        Calculate OG
      </Button>

      <Button variant="outlined" onClick={clearResult} sx={{ mt: 1, ml: 1 }}>
        Clear
      </Button>

      {result && (
        <Box
          sx={{
            mt: 3,
            py: 2,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="h6" gutterBottom sx={{ color: 'text.primary' }}>
            Estimated Results:
          </Typography>

          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Original Gravity (OG):
                </Typography>
                <Typography variant="body1" fontWeight="bold">
                  {result.originalGravity.toFixed(3)}
                </Typography>
              </Box>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Brix:
                </Typography>
                <Typography variant="body1" fontWeight="bold">
                  {result.brix.toFixed(2)}°Bx
                </Typography>
              </Box>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Potential ABV:
                </Typography>
                <Typography variant="body1" fontWeight="bold">
                  {result.potentialABV.toFixed(2)}%
                </Typography>
              </Box>
            </Grid>
          </Grid>

          <Alert severity="info" sx={{ mt: 2 }}>
            <Typography variant="body2">
              <strong>Note:</strong> This is an estimate. Actual OG may vary based on honey type,
              temperature, and other factors. Always measure with a hydrometer or refractometer when
              possible.
            </Typography>
          </Alert>
        </Box>
      )}

      {!formIsValid && !result && (
        <Alert severity="info" sx={{ mt: 2 }}>
          <Typography variant="body2">
            Enter your honey weight and water volume to estimate the original gravity of your mead.
          </Typography>
        </Alert>
      )}
    </CalculatorPageLayout>
  );
}
