import {
  Paper,
  Typography,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { useMe } from '../../hooks/useMe';
import { useUpdateMe } from './useUpdateMe';
import { useUnits } from '../batch-details/useUnits';
import { Icons } from '../../components/Icons';

export function VolumeUnitPreference() {
  const { data: user, isPending: userPending, error: userError } = useMe();
  const { data: units = [], isPending: unitsPending } = useUnits();
  const {
    mutate: updateMe,
    isPending: updateMePending,
    isSuccess: updateMeSuccess,
    isError: updateMeError,
  } = useUpdateMe();

  // Filter to only volume units
  const volumeUnits = units.filter((unit) => unit.key === 'gallons' || unit.key === 'liters');

  const handleUnitChange = (event: SelectChangeEvent<number | ''>) => {
    const newUnitId = event.target.value;
    if (typeof newUnitId === 'number') {
      updateMe({ preferredVolumeUnitId: newUnitId });
    }
  };

  const isLoading = userPending || unitsPending;

  if (isLoading) {
    return (
      <Paper
        component="section"
        square
        sx={{ py: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', py: 2 }}>
          <CircularProgress size={24} sx={{ mr: 2 }} />
          <Typography>Loading preferences...</Typography>
        </Box>
      </Paper>
    );
  }

  if (userError) {
    return (
      <Paper
        component="section"
        square
        sx={{ py: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}
      >
        <Alert severity="error">Failed to load user preferences. Please try again.</Alert>
      </Paper>
    );
  }

  return (
    <Paper
      component="section"
      square
      sx={{ py: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Icons.gallon sx={{ mr: 2, fontSize: 28, color: 'primary.main' }} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Volume Unit Preference
        </Typography>
      </Box>

      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Choose your preferred volume unit for displaying batch sizes and measurements throughout the
        app.
      </Typography>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
        <FormControl sx={{ minWidth: 200 }}>
          <InputLabel>Preferred Volume Unit</InputLabel>
          <Select
            value={user.preferredVolumeUnitId ?? ''}
            label="Preferred Volume Unit"
            onChange={handleUnitChange}
            disabled={updateMePending}
          >
            {volumeUnits.map((unit) => (
              <MenuItem key={unit.id} value={unit.id}>
                {unit.name} ({unit.abbreviation})
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {updateMePending && <CircularProgress size={20} />}
      </Box>

      {updateMeSuccess && (
        <Alert severity="success" sx={{ mt: 2 }}>
          Volume unit preference updated successfully!
        </Alert>
      )}

      {updateMeError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          Failed to update volume unit preference. Please try again.
        </Alert>
      )}

      <Typography variant="body2" color="text.secondary" sx={{ mt: 2, fontStyle: 'italic' }}>
        This setting will be used as the default when creating new batches and viewing volume
        measurements.
      </Typography>
    </Paper>
  );
}
