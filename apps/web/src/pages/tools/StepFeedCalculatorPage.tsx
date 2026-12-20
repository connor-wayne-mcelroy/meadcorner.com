import { useCalculation } from '../../hooks/useCalculation';
import { decimal } from '@meadcorner/brewing/decimal';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Typography, TextField, Alert, Grid, Button, Divider } from '@mui/material';
import { useRef } from 'react';
import {
  stepFeedCalculatorSchema,
  stepFeedCalculatorDefaults,
  type StepFeedCalculatorData,
  type StepFeedPlan,
} from '../../schemas/stepFeedCalculator';
import {
  useCalculatorVolumeUnits,
  useFillDefaultVolumeUnit,
} from '../../hooks/useCalculatorVolumeUnits';
import { UnitsLoadError } from '../../components/UnitsLoadError';
import { litersToGallons } from '../../utils/volumeUtils';
import { CalculatorPageLayout } from '../../components/CalculatorPageLayout';
import { UnitToggleGroup } from '../../components/UnitToggleGroup';

import { buildPlan } from '@meadcorner/brewing/stepFeed';

export function StepFeedCalculatorPage() {
  const { volumeUnits, preferredUnit, unitsError, retryUnits } = useCalculatorVolumeUnits();

  const defaultWeightUnit = preferredUnit?.key === 'liters' ? 'kg' : 'lbs';

  const methods = useForm<StepFeedCalculatorData>({
    resolver: zodResolver(stepFeedCalculatorSchema),
    defaultValues: {
      ...stepFeedCalculatorDefaults,
      weightUnit: defaultWeightUnit,
      volumeUnitId: preferredUnit?.id,
    },
    mode: 'onBlur',
  });

  const { watch, handleSubmit } = methods;
  const [plan, setPlan] = useCalculation<StepFeedCalculatorData, StepFeedPlan>(watch);
  const watchedValues = watch();
  const watchedVolumeUnitId = watchedValues.volumeUnitId;
  const volumeUnit = volumeUnits.find((unit) => unit.id === watchedVolumeUnitId);
  const watchedWeightUnit = watchedValues.weightUnit;

  const weightUnitChosen = useRef(false);
  useFillDefaultVolumeUnit(preferredUnit, watchedVolumeUnitId, (unit) => {
    methods.setValue('volumeUnitId', unit.id);
    // Follow the volume system unless the visitor already picked a weight unit.
    if (!weightUnitChosen.current) {
      methods.setValue('weightUnit', unit.key === 'liters' ? 'kg' : 'lbs');
    }
  });

  const startingVolumeNum = decimal(watchedValues.startingVolume);
  const startingOgNum = decimal(watchedValues.startingOg);
  const targetAbvNum = decimal(watchedValues.targetAbv);
  const numberOfStepsNum = decimal(watchedValues.numberOfSteps);

  const formIsValid =
    !!volumeUnit &&
    !isNaN(startingVolumeNum) &&
    startingVolumeNum > 0 &&
    !isNaN(startingOgNum) &&
    startingOgNum >= 1.0 &&
    startingOgNum <= 1.3 &&
    !isNaN(targetAbvNum) &&
    targetAbvNum > 0 &&
    targetAbvNum <= 25 &&
    Number.isInteger(numberOfStepsNum) &&
    numberOfStepsNum >= 1 &&
    numberOfStepsNum <= 10;

  const onSubmit = () => {
    if (!formIsValid) return;
    const startingVolumeGal =
      volumeUnit?.key === 'liters' ? litersToGallons(startingVolumeNum) : startingVolumeNum;
    setPlan(
      buildPlan({
        startingVolumeGal,
        startingOg: startingOgNum,
        targetAbv: targetAbvNum,
        numberOfSteps: numberOfStepsNum,
        weightUnit: watchedWeightUnit,
      })
    );
  };

  const clearResult = () => {
    methods.reset({
      ...stepFeedCalculatorDefaults,
      weightUnit: defaultWeightUnit,
      volumeUnitId: preferredUnit?.id,
    });
    setPlan(null);
  };

  return (
    <CalculatorPageLayout
      title="Step Feed Planner"
      description="Plan staggered honey additions to reach a higher target ABV without stressing the yeast. Each step adds honey after the gravity has dropped ~30 points."
      formMethods={methods}
    >
      {unitsError && <UnitsLoadError onRetry={retryUnits} />}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            name="startingVolume"
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                fullWidth
                label={`Starting Volume (${volumeUnit?.abbreviation || 'gal'})`}
                // Held until the default unit is set, so a volume typed under
                // the fallback "gal" label isn't read as liters.
                disabled={!volumeUnit}
                placeholder="e.g., 1"
                error={!!error}
                helperText={error?.message}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
            )}
          />
          {volumeUnits.length > 0 && (
            <UnitToggleGroup
              label="Volume unit"
              options={volumeUnits.map((unit) => ({ value: unit.id, label: unit.abbreviation }))}
              value={watchedVolumeUnitId}
              onChange={(id) => methods.setValue('volumeUnitId', id)}
            />
          )}
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            name="startingOg"
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                fullWidth
                label="Starting OG"
                placeholder="e.g., 1.090"
                error={!!error}
                helperText={error?.message ?? 'Pre-step gravity (1.080-1.100 typical)'}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
            )}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            name="targetAbv"
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                fullWidth
                label="Target Final ABV (%)"
                placeholder="e.g., 14"
                error={!!error}
                helperText={error?.message}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
            )}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            name="numberOfSteps"
            control={methods.control}
            render={({ field, fieldState: { error } }) => (
              <TextField
                {...field}
                fullWidth
                label="Number of Step Feeds"
                placeholder="e.g., 3"
                error={!!error}
                helperText={error?.message}
                slotProps={{ htmlInput: { inputMode: 'numeric' } }}
              />
            )}
          />
        </Grid>

        <Grid size={{ xs: 12 }}>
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
            sx={{ mt: 0 }}
          />
        </Grid>
      </Grid>

      <Button
        variant="contained"
        onClick={handleSubmit(onSubmit)}
        disabled={!formIsValid}
        size="large"
        sx={{ mt: 2 }}
      >
        Plan Step Feeds
      </Button>

      <Button variant="outlined" onClick={clearResult} sx={{ mt: 1, ml: 1 }}>
        Clear
      </Button>

      {plan && (
        <Box
          sx={{
            mt: 3,
            py: 2,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="h6" gutterBottom>
            Plan
          </Typography>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Initial honey:
            </Typography>
            <Typography variant="body1" fontWeight="bold">
              {plan.initialHoney.toFixed(2)} {plan.weightUnitLabel} (target OG{' '}
              {plan.initialOG.toFixed(3)})
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Total honey across all steps:
            </Typography>
            <Typography variant="body1" fontWeight="bold">
              {plan.totalHoney.toFixed(2)} {plan.weightUnitLabel}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Projected final ABV:
            </Typography>
            <Typography variant="body1" fontWeight="bold">
              {plan.projectedABV.toFixed(2)}%
            </Typography>
          </Box>

          <Divider sx={{ my: 2 }} />

          {plan.steps.map((step) => (
            <Box
              key={step.stepNumber}
              sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}
            >
              <Typography variant="body2" color="text.secondary">
                Step {step.stepNumber}: add {step.honeyToAdd.toFixed(2)} {step.weightUnitLabel}
              </Typography>
              <Typography variant="body2">
                {step.preFeedingTargetSg.toFixed(3)} → {step.postFeedingTargetSg.toFixed(3)}
              </Typography>
            </Box>
          ))}

          <Alert severity="info" sx={{ mt: 2 }}>
            <Typography variant="body2">
              Estimates assume ~35 gravity points per pound of honey per gallon. Take real gravity
              readings before and after each addition and log them in your batch journal so the
              actual ABV can be calculated from measured data.
            </Typography>
          </Alert>
        </Box>
      )}

      {!plan && (
        <Alert severity="info" sx={{ mt: 2 }}>
          <Typography variant="body2">
            Enter your starting volume, OG, target ABV, and how many step feeds you want, then
            we&apos;ll plan how much honey to add at each stage.
          </Typography>
        </Alert>
      )}
    </CalculatorPageLayout>
  );
}
