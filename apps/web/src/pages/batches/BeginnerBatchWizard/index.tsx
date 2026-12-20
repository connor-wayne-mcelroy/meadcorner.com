import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogActions,
  Box,
  Button,
  Typography,
  CircularProgress,
  Chip,
  Paper,
} from '@mui/material';
import { AutoAwesome as AutoAwesomeIcon } from '@mui/icons-material';
import { useMe } from '../../../hooks/useMe';
import { useUnits } from '../../batch-details/useUnits';
import { useCreateBatch } from '../CreateBatchDialog/useCreateBatch';
import { updateBatch } from '../../../api/batches';
import { getIngredients } from '../../../api/ingredients';
import type { Unit } from '../../../api/units';
import { OptionCard } from './components/OptionCard';
import { StepDots } from './components/StepDots';
import { PRESETS, UNIT_SYSTEM_OPTIONS } from './constants';
import { starterPlan, starterRows } from '@meadcorner/brewing/recipe';
import { addBatchIngredient } from '../../../api/batchIngredients';
import type { BeginnerPreset, BeginnerVolumeUnit, Step } from './types';

interface BeginnerBatchWizardProps {
  open: boolean;
  onClose: () => void;
}

export function BeginnerBatchWizard({ open, onClose }: BeginnerBatchWizardProps) {
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>(0);
  const [preset, setPreset] = useState<BeginnerPreset>('traditional');
  const [volumeUnit, setVolumeUnit] = useState<BeginnerVolumeUnit>('gallons');
  const [isCreating, setIsCreating] = useState(false);

  const { data: user } = useMe();
  const { data: units = [] } = useUnits();
  const { data: ingredients = [], isLoading: loadingIngredients } = useQuery({
    queryKey: ['ingredients'],
    queryFn: getIngredients,
  });
  const createBatchMutation = useCreateBatch();
  const plan = useMemo(() => starterPlan(preset, volumeUnit), [preset, volumeUnit]);
  const { name, description, gallons, recipeInstructions } = plan;

  // Find the preferred unit based on wizard selection
  const preferredUnit = useMemo(() => {
    const overrideUnit = volumeUnit
      ? units.find((u: Unit) => u.key === volumeUnit)
      : undefined;
    const byId = user?.preferredVolumeUnitId
      ? units.find((u) => u.id === user.preferredVolumeUnitId)
      : undefined;
    const byKey = units.find((u: Unit) => u.key === 'gallons' || u.key === 'liters');
    return overrideUnit ?? byId ?? byKey;
  }, [volumeUnit, units, user?.preferredVolumeUnitId]);

  const goBack = () => setStep((s) => (s > 0 ? ((s - 1) as Step) : s));
  const goNext = () => setStep((s) => (s < 2 ? ((s + 1) as Step) : s));

  const handleClose = () => {
    // Reset state when closing
    setStep(0);
    setPreset('traditional');
    setVolumeUnit('gallons');
    setIsCreating(false);
    onClose();
  };

  const handleCreateBatch = async () => {
    if (!preferredUnit || loadingIngredients) {
      return;
    }

    setIsCreating(true);

    try {
      // Build batch payload (recipeInstructions not included in create schema)
      const batchPayload = {
        name,
        description,
        gallons,
        startDate: new Date().toISOString(),
        preferredVolumeUnitId: preferredUnit.id,
        fermentationCompleted: false,
        fermentationCompletedAt: null,
      };

      // Create the batch
      const batch = await createBatchMutation.mutateAsync(batchPayload);

      // Update the batch with recipe instructions (must be done after creation)
      await updateBatch(batch.id, { recipeInstructions });

      // Add ingredients to the batch
      try {
        for (const row of starterRows(plan, ingredients, units)) {
          await addBatchIngredient(batch.id, row);
        }
      } catch (error) {
        // Ingredients are optional; batch creation succeeded
        console.warn('Failed to add ingredients:', error);
      }

      // Close wizard and navigate to batch
      handleClose();
      navigate(`/batches/${batch.id}`);
    } catch {
      // Error is handled by useCreateBatch's error handler
      setIsCreating(false);
    }
  };

  // Show loading state
  if (isCreating || !preferredUnit) {
    return (
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogContent>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              py: 8,
            }}
          >
            <CircularProgress size={48} />
            <Typography variant="body1" color="text.secondary" sx={{ mt: 2 }}>
              Creating your beginner batch...
            </Typography>
          </Box>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogContent sx={{ p: 3 }}>
        {/* Header */}
        <Box sx={{ mb: 2 }}>
          <Chip
            icon={<AutoAwesomeIcon sx={{ fontSize: 18 }} />}
            label="Beginner Batch Wizard"
            color="primary"
            size="small"
            sx={{
              fontWeight: 800,
              fontSize: 12,
              letterSpacing: 0.4,
              '& .MuiChip-icon': { color: 'inherit' },
            }}
          />

          <Typography variant="h5" fontWeight={800} sx={{ mt: 1.5, lineHeight: 1.2 }}>
            Build your first batch in 3 steps
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Choose a flavor and batch size, then review the recipe before saving.
          </Typography>
          <StepDots step={step} />
        </Box>

        {/* Step 0: Pick a recipe */}
        {step === 0 && (
          <Box>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 0.5 }}>
              Pick a recipe
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Each recipe makes a still mead. You can edit the recipe after saving.
            </Typography>
            <Box sx={{ mt: 1.5 }}>
              {PRESETS.map((p) => (
                <OptionCard
                  key={p.id}
                  title={p.title}
                  subtitle={p.blurb}
                  selected={preset === p.id}
                  onPress={() => setPreset(p.id)}
                  iconName={p.icon}
                />
              ))}
            </Box>
          </Box>
        )}

        {/* Step 1: Choose measurement system */}
        {step === 1 && (
          <Box>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 0.5 }}>
              Choose your batch size
            </Typography>
            <Typography variant="body2" color="text.secondary">
              The ingredient amounts change with the size you choose.
            </Typography>
            <Box sx={{ mt: 1.5 }}>
              {UNIT_SYSTEM_OPTIONS.map((o) => (
                <OptionCard
                  key={o.unit}
                  title={o.title}
                  subtitle={o.sub}
                  selected={volumeUnit === o.unit}
                  onPress={() => setVolumeUnit(o.unit)}
                  iconName={o.icon}
                />
              ))}
            </Box>
          </Box>
        )}

        {/* Step 2: Review */}
        {step === 2 && (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 1.5 }}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 0.5 }}>
                  Your recipe
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  The full recipe will be saved with your new batch.
                </Typography>
              </Box>
              <Chip
                label="READY"
                color="primary"
                size="small"
                sx={{ fontWeight: 800, fontSize: 12, letterSpacing: 0.6 }}
              />
            </Box>

            <Paper
              variant="outlined"
              sx={{
                mt: 1.5,
                p: 2,
                maxHeight: 300,
                overflow: 'auto',
                bgcolor: 'grey.50',
              }}
            >
              <Typography
                component="pre"
                sx={{
                  fontSize: 12,
                  lineHeight: 1.5,
                  fontFamily: 'monospace',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  m: 0,
                  color: 'text.secondary',
                }}
              >
                {recipeInstructions}
              </Typography>
            </Paper>

            <Button
              variant="contained"
              fullWidth
              onClick={handleCreateBatch}
              disabled={isCreating || loadingIngredients}
              startIcon={<AutoAwesomeIcon />}
              sx={{ mt: 2, py: 1.5, fontWeight: 700 }}
            >
              {isCreating ? 'Creating...' : 'Create this beginner batch'}
            </Button>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2, pt: 0 }}>
        <Button onClick={step === 0 ? handleClose : goBack} disabled={isCreating}>
          {step === 0 ? 'Close' : 'Back'}
        </Button>
        {step !== 2 && (
          <Button variant="contained" onClick={goNext}>
            Next
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
