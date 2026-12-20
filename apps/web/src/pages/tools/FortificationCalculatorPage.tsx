import {
  solveSpiritVolume,
  solveResultingAbv,
  type FortificationResult,
} from '@meadcorner/brewing/fortification';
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
  ToggleButtonGroup,
  ToggleButton,
} from '@mui/material';
import {
  fortificationCalculatorSchema,
  fortificationCalculatorDefaults,
  type FortificationCalculatorData,
} from '../../schemas/fortificationCalculator';
import { CalculatorPageLayout } from '../../components/CalculatorPageLayout';
import {
  useCalculatorVolumeUnits,
  useFillDefaultVolumeUnit,
} from '../../hooks/useCalculatorVolumeUnits';
import { UnitsLoadError } from '../../components/UnitsLoadError';

export function FortificationCalculatorPage() {
  const { volumeUnits, preferredUnit, unitsError, retryUnits } = useCalculatorVolumeUnits();

  const methods = useForm<FortificationCalculatorData>({
    defaultValues: {
      ...fortificationCalculatorDefaults,
      volumeUnitId: preferredUnit?.id,
    },
    resolver: zodResolver(fortificationCalculatorSchema),
    mode: 'onChange',
  });

  const { watch, setValue } = methods;
  const watchedValues = watch();

  const mode = watchedValues.mode;
  const batchVol = decimal(watchedValues.batchVolume);
  const currentAbv = decimal(watchedValues.currentABV);
  const spiritAbv = decimal(watchedValues.spiritABV);
  const targetAbv = decimal(watchedValues.targetABV ?? '');
  const spiritVolInput = decimal(watchedValues.spiritVolume ?? '');

  const selectedUnitId = watchedValues.volumeUnitId;
  const selectedUnit = volumeUnits.find((unit) => unit.id === selectedUnitId);

  useFillDefaultVolumeUnit(preferredUnit, selectedUnitId, (unit) => {
    setValue('volumeUnitId', unit.id);
  });
  const unitAbbrev = selectedUnit?.abbreviation ?? 'gal';

  const baseInputsValid =
    !!selectedUnit &&
    !isNaN(batchVol) &&
    !isNaN(currentAbv) &&
    !isNaN(spiritAbv) &&
    batchVol > 0 &&
    currentAbv >= 0 &&
    currentAbv <= 25 &&
    spiritAbv <= 100 &&
    spiritAbv > 0;

  let result: FortificationResult | null = null;
  let edgeNotice: string | null = null;
  if (baseInputsValid && mode === 'solveSpirit' && targetAbv > 0) {
    const outcome = solveSpiritVolume(batchVol, currentAbv, spiritAbv, targetAbv);
    if (outcome.kind === 'ok') result = outcome.result;
    else edgeNotice = outcome.message;
  } else if (baseInputsValid && mode !== 'solveSpirit' && spiritVolInput > 0) {
    result = solveResultingAbv(batchVol, currentAbv, spiritAbv, spiritVolInput);
  }
  return (
    <CalculatorPageLayout
      title="Fortification Calculator"
      description="Plan a distilled-spirit fortification: solve for the spirit volume needed to hit a target ABV, or for the resulting ABV given a spirit volume on hand."
      formMethods={methods}
    >
      {unitsError && <UnitsLoadError onRetry={retryUnits} />}
      <Controller
        name="mode"
        control={methods.control}
        render={({ field }) => (
          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Calculation Mode
            </Typography>
            <ToggleButtonGroup
              {...field}
              exclusive
              fullWidth
              color="primary"
              onChange={(_, value) => {
                if (value !== null) {
                  field.onChange(value);
                  // Clear the inactive mode's input so stale validation errors don't linger.
                  if (value === 'solveSpirit') {
                    setValue('spiritVolume', '');
                  } else {
                    setValue('targetABV', '');
                  }
                }
              }}
            >
              <ToggleButton value="solveSpirit">Solve for Spirit Volume</ToggleButton>
              <ToggleButton value="solveAbv">Solve for Resulting ABV</ToggleButton>
            </ToggleButtonGroup>
          </Box>
        )}
      />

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
            name="currentABV"
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                fullWidth
                label="Current Batch ABV (%)"
                placeholder="e.g., 12.5"
                error={!!error}
                helperText={error?.message}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Controller
            name="spiritABV"
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                fullWidth
                label="Spirit ABV (%)"
                placeholder="e.g., 40 (vodka), 95 (neutral grain)"
                error={!!error}
                helperText={error?.message}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
            )}
          />
        </Grid>
      </Grid>

      {mode === 'solveSpirit' ? (
        <Controller
          name="targetABV"
          control={methods.control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              fullWidth
              label="Target ABV (%)"
              placeholder="e.g., 18"
              error={!!error}
              helperText={error?.message}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          )}
        />
      ) : (
        <Controller
          name="spiritVolume"
          control={methods.control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              fullWidth
              label={`Spirit Volume to Add (${unitAbbrev})`}
              // Held until the default unit is set, so a volume typed under
              // the fallback "gal" label isn't read as liters.
              disabled={!selectedUnit}
              placeholder="e.g., 0.5"
              error={!!error}
              helperText={error?.message}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          )}
        />
      )}

      {edgeNotice && <Alert severity="warning">{edgeNotice}</Alert>}

      {result ? (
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
            {mode === 'solveSpirit' && (
              <Box>
                <Typography variant="subtitle1" gutterBottom>
                  Spirit to Add:
                </Typography>
                <Typography variant="h6" color="primary">
                  {result.spiritVol.toFixed(3)} {unitAbbrev}
                </Typography>
              </Box>
            )}

            <Box>
              <Typography variant="subtitle1" gutterBottom>
                {mode === 'solveSpirit' ? 'Resulting ABV:' : 'New ABV:'}
              </Typography>
              <Typography variant="h6" color="primary">
                {result.newAbv.toFixed(2)}%
              </Typography>
            </Box>

            <Box>
              <Typography variant="subtitle1" gutterBottom>
                New Total Volume:
              </Typography>
              <Typography variant="h6" color="text.primary">
                {result.newVol.toFixed(2)} {unitAbbrev}
              </Typography>
            </Box>
          </Stack>
        </Box>
      ) : (
        !edgeNotice && (
          <Alert severity="info">
            {mode === 'solveSpirit'
              ? 'Enter your batch volume, current ABV, spirit ABV, and target ABV to calculate the spirit volume needed.'
              : 'Enter your batch volume, current ABV, spirit ABV, and the spirit volume you plan to add to calculate the resulting ABV.'}
          </Alert>
        )
      )}

      <Alert severity="info">
        <Typography variant="body2">
          <strong>Note:</strong> The calculation assumes ethanol blends linearly by volume and that
          the mixture is well stirred before measurement. Real spirits contain a small amount of
          water, so the actual final volume and ABV may differ slightly. Adding spirit dilutes
          residual sugars, which will lower the perceived sweetness of the finished mead.
        </Typography>
      </Alert>
    </CalculatorPageLayout>
  );
}
