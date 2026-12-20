import { UnitToggleGroup } from '../../components/UnitToggleGroup';
import { useCalculation } from '../../hooks/useCalculation';
import { decimal } from '@meadcorner/brewing/decimal';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Box,
  Typography,
  TextField,
  Stack,
  Alert,
  MenuItem,
  Grid,
  Button,
  Chip,
  Divider,
} from '@mui/material';
import {
  tosnaCalculatorSchema,
  tosnaCalculatorDefaults,
  type TOSNACalculatorData,
  type TOSNA30Result,
} from '../../schemas/tosnaCalculator';
import {
  useCalculatorVolumeUnits,
  useFillDefaultVolumeUnit,
} from '../../hooks/useCalculatorVolumeUnits';
import { UnitsLoadError } from '../../components/UnitsLoadError';
import { gallonsToLiters } from '../../utils/volumeUtils';

import { useIsMutating } from '@tanstack/react-query';
import { ADD_TOSNA_MUTATION_KEY } from '../../hooks/useAddTOSNAToBatch';
import { SaveTOSNAToBatch } from './SaveTOSNAToBatch';
import { SaveToBatchPrompt } from '../../components/SaveToBatchPrompt';
import { useAccountReady } from '../../hooks/useAccountReady';
import { CalculatorPageLayout } from '../../components/CalculatorPageLayout';

// Yeast Nutrient Factors
import { calculateTOSNA30, NUTRIENT_FACTORS } from '@meadcorner/brewing/tosna';

export function TOSNA30CalculatorPage() {
  const { volumeUnits, preferredUnit, unitsError, retryUnits } = useCalculatorVolumeUnits();
  const accountReady = useAccountReady();
  // Clearing unmounts the save control, so hold it while a save is running.
  const saving = useIsMutating({ mutationKey: ADD_TOSNA_MUTATION_KEY }) > 0;

  const methods = useForm<TOSNACalculatorData>({
    defaultValues: {
      ...tosnaCalculatorDefaults,
      volumeUnitId: preferredUnit?.id || undefined,
    },
    resolver: zodResolver(tosnaCalculatorSchema),
    mode: 'onBlur',
  });

  const { watch } = methods;
  const [result, setResult] = useCalculation<TOSNACalculatorData, TOSNA30Result>(watch);
  const watchedValues = watch();

  const batchVolumeNum = decimal(watchedValues.batchVolume);
  const originalGravityNum = decimal(watchedValues.originalGravity);
  const yeastNutrientFactorNum = decimal(watchedValues.yeastNutrientFactor);
  const selectedUnitId = watchedValues.volumeUnitId;

  const selectedUnit = volumeUnits.find((unit) => unit.id === selectedUnitId);

  useFillDefaultVolumeUnit(preferredUnit, selectedUnitId, (unit) => {
    methods.setValue('volumeUnitId', unit.id);
  });

  // Convert batch volume to liters for calculations
  const batchVolumeLiters =
    selectedUnit?.key === 'gallons' ? gallonsToLiters(batchVolumeNum) : batchVolumeNum;

  const isValid =
    !!selectedUnit &&
    !isNaN(batchVolumeNum) &&
    !isNaN(originalGravityNum) &&
    !isNaN(yeastNutrientFactorNum) &&
    batchVolumeNum > 0 &&
    originalGravityNum > 1.0 &&
    yeastNutrientFactorNum > 0;

  const calculateTOSNA = methods.handleSubmit(() => {
    if (!isValid) return;

    try {
      const results = calculateTOSNA30(
        batchVolumeLiters,
        originalGravityNum,
        yeastNutrientFactorNum
      );

      setResult(results);
    } catch (error) {
      console.error('Error in TOSNA calculation:', error);
    }
  });

  const clearResult = () => {
    methods.reset();
    setResult(null);
  };

  return (
    <>
      <CalculatorPageLayout
        title="TOSNA 3.0 Calculator"
        description="Calculate nutrient additions using the TOSNA 3.0 method for optimal yeast health and fermentation."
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

        <Controller
          name="originalGravity"
          control={methods.control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              fullWidth
              label="Original Gravity (e.g., 1.100)"
              placeholder="e.g., 1.100"
              error={!!error}
              helperText={error?.message}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          )}
        />

        <Box>
          <Typography variant="subtitle1" gutterBottom>
            Yeast Nutrient Factor
          </Typography>
          <UnitToggleGroup
            label="Yeast Nutrient Factor"
            options={NUTRIENT_FACTORS}
            value={watchedValues.yeastNutrientFactor}
            onChange={(factor) =>
              methods.setValue('yeastNutrientFactor', factor, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            sx={{ flexWrap: 'wrap' }}
          />
        </Box>

        <Button
          variant="contained"
          onClick={calculateTOSNA}
          disabled={!isValid}
          size="large"
          sx={{ mt: 2 }}
        >
          Calculate TOSNA 3.0
        </Button>

        {result && (
          <Box
            sx={{
              py: 2,
              borderTop: 1,
              borderColor: 'divider',
            }}
          >
            <Typography variant="h5" gutterBottom sx={{ color: 'text.primary' }}>
              TOSNA 3.0 Results
            </Typography>

            <Stack spacing={2}>
              <Box>
                <Typography variant="subtitle1" gutterBottom>
                  Calculations
                </Typography>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">
                      Brix:
                    </Typography>
                    <Typography variant="body1" fontWeight="bold">
                      {result.brix.toFixed(2)}°Bx
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">
                      YAN per Liter:
                    </Typography>
                    <Typography variant="body1" fontWeight="bold">
                      {result.yanPerLiter.toFixed(1)} mg/L
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="body2" color="text.secondary">
                      Total YAN Needed:
                    </Typography>
                    <Typography variant="body1" fontWeight="bold">
                      {result.totalYAN_mg.toFixed(1)} mg
                    </Typography>
                  </Grid>
                </Grid>
              </Box>

              <Divider />

              <Box>
                <Typography variant="subtitle1" gutterBottom>
                  Go-Ferm Requirements
                </Typography>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">
                      Go-Ferm Amount:
                    </Typography>
                    <Typography variant="body1" fontWeight="bold">
                      {result.goFermAmount_g.toFixed(1)} g
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">
                      YAN from Go-Ferm:
                    </Typography>
                    <Typography variant="body1" fontWeight="bold">
                      {result.goFermYAN_mg.toFixed(1)} mg
                    </Typography>
                  </Grid>
                </Grid>
              </Box>

              <Divider />

              <Box>
                <Typography variant="subtitle1" gutterBottom>
                  Fermaid-O Requirements
                </Typography>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">
                      Total Fermaid-O:
                    </Typography>
                    <Typography variant="body1" fontWeight="bold">
                      {result.fermaidO_total_g.toFixed(2)} g
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">
                      Per Feeding:
                    </Typography>
                    <Typography variant="body1" fontWeight="bold">
                      {result.fermaidO_per_feeding_g.toFixed(2)} g
                    </Typography>
                  </Grid>
                </Grid>
              </Box>

              <Divider />

              <Box>
                <Typography variant="subtitle1" gutterBottom>
                  Feeding Schedule
                </Typography>
                <Stack spacing={1}>
                  {result.feedingSchedule.map((feeding, index) => (
                    <Box
                      key={index}
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        p: 1.5,
                        backgroundColor: 'background.paper',
                        borderRadius: 1,
                        border: '1px solid',
                        borderColor: 'divider',
                      }}
                    >
                      <Box>
                        <Typography variant="body1" fontWeight="bold">
                          Day {feeding.day}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {feeding.description}
                        </Typography>
                      </Box>
                      <Chip
                        label={`${feeding.amount_g.toFixed(2)} g`}
                        color="primary"
                        variant="outlined"
                      />
                    </Box>
                  ))}
                </Stack>
              </Box>

              <Alert severity="info">
                <Typography variant="body2">
                  <strong>Note:</strong> TOSNA 3.0 uses Fermaid-O with 4× efficiency factor. The 4th
                  feeding should be at ~1/3 sugar break or day 7, whichever comes first. Monitor
                  fermentation progress and adjust timing as needed.
                </Typography>
              </Alert>

              <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
                {accountReady ? <SaveTOSNAToBatch result={result} /> : <SaveToBatchPrompt />}
                <Button variant="outlined" onClick={clearResult} disabled={saving} sx={{ flex: 1 }}>
                  Clear & Recalculate
                </Button>
              </Box>

              <Box
                sx={{
                  p: 2,
                  backgroundColor: 'background.paper',
                  borderRadius: 1,
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Typography variant="subtitle1" gutterBottom>
                  Formula Used:
                </Typography>
                <Stack spacing={1}>
                  <Typography variant="body2">
                    <strong>OG to Brix:</strong> Brix = (182.4601 × OG³) - (775.6821 × OG²) +
                    (1262.7794 × OG) - 669.5622
                  </Typography>
                  <Typography variant="body2">
                    <strong>YAN per Liter:</strong> YAN/L = Brix × Nutrient Factor
                  </Typography>
                  <Typography variant="body2">
                    <strong>Total YAN:</strong> Total YAN = YAN/L × Batch Volume (L)
                  </Typography>
                  <Typography variant="body2">
                    <strong>Go-Ferm:</strong> 1g per liter (standard pitch rate)
                  </Typography>
                  <Typography variant="body2">
                    <strong>Fermaid-O:</strong> (Remaining YAN) ÷ 160 mg/g (4× efficiency)
                  </Typography>
                </Stack>
                <Alert severity="warning" sx={{ mt: 2 }}>
                  <Typography variant="body2">
                    <strong>⚠️ Formula Verification:</strong> If you can confirm the correct formula
                    from authoritative sources, please let us know and we&apos;ll update it
                    accordingly.
                  </Typography>
                </Alert>
              </Box>
            </Stack>
          </Box>
        )}

        {!isValid && !result && (
          <Alert severity="info">
            <Typography variant="body2">
              Enter your batch volume, original gravity, and yeast nutrient factor to calculate the
              optimal TOSNA 3.0 nutrient schedule for your mead. Go-Ferm amount is calculated based
              on standard pitch rate (1g per liter).
            </Typography>
          </Alert>
        )}
      </CalculatorPageLayout>
    </>
  );
}
