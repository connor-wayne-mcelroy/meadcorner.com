import { TextField, Grid, MenuItem } from '@mui/material';
import { useFormContext, Controller } from 'react-hook-form';
import type { CreateMeadBatch } from '../../schemas/batch';
import { useUnits } from '../../pages/batch-details/useUnits';
import { useState } from 'react';
import { parseVolumeDraft, volumeText, type VolumeDraft } from '@meadcorner/brewing/volumeDraft';

interface VolumeInputProps {
  isPending: boolean;
}

export function VolumeInput({ isPending }: VolumeInputProps) {
  const { control, watch } = useFormContext<CreateMeadBatch>();
  const { data: units = [] } = useUnits();

  // Filter to only volume units using the key field
  const volumeUnits = units.filter((unit) => unit.key === 'gallons' || unit.key === 'liters');

  const preferredVolumeUnitId = watch('preferredVolumeUnitId');
  const gallons = watch('gallons');

  // Get the currently selected unit
  const selectedUnit = volumeUnits.find((unit) => unit.id === preferredVolumeUnitId);

  const [draft, setDraft] = useState<VolumeDraft>();
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Controller
          name="gallons"
          control={control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              label="Estimated Volume"
              inputRef={field.ref}
              name={field.name}
              value={volumeText(gallons, selectedUnit, draft)}
              onBlur={field.onBlur}
              onChange={(event) => {
                const next = parseVolumeDraft(event.target.value, selectedUnit);
                if (next) {
                  setDraft(next);
                  field.onChange(next.gallons);
                }
              }}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              disabled={isPending}
              error={!!error}
              helperText={error?.message}
              required
              fullWidth
            />
          )}
        />
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <Controller
          name="preferredVolumeUnitId"
          control={control}
          render={({ field, fieldState: { error } }) => (
            <TextField
              {...field}
              label="Unit"
              select
              fullWidth
              disabled={isPending}
              error={!!error}
              helperText={error?.message}
              placeholder="Gallons"
              required
              onChange={(event) => field.onChange(Number(event.target.value))}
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
  );
}
