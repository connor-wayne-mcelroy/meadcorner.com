import { useForm, FormProvider, Controller, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  TextField,
  Switch,
  FormControlLabel,
  Typography,
  Stack,
  Alert,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs from 'dayjs';
import { useState } from 'react';
import {
  createStepFeedSchema,
  stepFeedDefaults,
  type CreateStepFeed,
} from '../../../../../schemas/stepFeeds';
import { useCreateStepFeed } from './useCreateStepFeed';
import { useUnits } from '../../../useUnits';

interface CreateStepFeedDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
}

function StepFeedForm({ isPending }: { isPending: boolean }) {
  const {
    control,
    register,
    formState: { errors },
    watch,
    setValue,
  } = useFormContext<CreateStepFeed>();
  const { data: units = [] } = useUnits();
  const volumeUnits = units.filter((u) => u.key === 'gallons' || u.key === 'liters');

  const preFeedingSg = watch('preFeedingSg');
  const postFeedingSg = watch('postFeedingSg');
  const volumeChange = watch('volumeChange');

  const [showVolume, setShowVolume] = useState<boolean>(volumeChange != null);

  const bump =
    typeof preFeedingSg === 'number' && typeof postFeedingSg === 'number'
      ? postFeedingSg - preFeedingSg
      : null;

  return (
    <Stack spacing={2} sx={{ pt: 1 }}>
      <Controller
        name="date"
        control={control}
        render={({ field, fieldState }) => (
          <DatePicker
            label="Measurement Date"
            value={dayjs(field.value)}
            onChange={(date: dayjs.Dayjs | null) => field.onChange(date?.toISOString() ?? '')}
            disabled={isPending}
            slotProps={{
              textField: {
                fullWidth: true,
                required: true,
                error: !!fieldState.error,
                helperText: fieldState.error?.message,
              },
            }}
          />
        )}
      />

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          p: 2,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1,
        }}
      >
        <Typography variant="subtitle2">Gravity Measurements</Typography>
        <TextField
          label="Pre-Feeding Gravity (SG)"
          type="number"
          fullWidth
          required
          disabled={isPending}
          error={!!errors.preFeedingSg}
          helperText={errors.preFeedingSg?.message ?? 'SG just before adding the honey'}
          slotProps={{ htmlInput: { step: 0.001, min: 0.9, max: 1.3 } }}
          {...register('preFeedingSg', { valueAsNumber: true })}
        />
        <TextField
          label="Post-Feeding Gravity (SG)"
          type="number"
          fullWidth
          required
          disabled={isPending}
          error={!!errors.postFeedingSg}
          helperText={errors.postFeedingSg?.message ?? 'SG right after mixing the honey in'}
          slotProps={{ htmlInput: { step: 0.001, min: 0.9, max: 1.3 } }}
          {...register('postFeedingSg', { valueAsNumber: true })}
        />
        {bump !== null && bump >= 0 && (
          <Typography variant="caption" color="text.secondary">
            Gravity bump: +{bump.toFixed(3)}
          </Typography>
        )}
      </Box>

      <FormControlLabel
        control={
          <Switch
            checked={showVolume}
            onChange={(e) => {
              setShowVolume(e.target.checked);
              if (!e.target.checked) {
                setValue('volumeChange', null);
                setValue('volumeChangeUnitId', null);
              }
            }}
            disabled={isPending}
          />
        }
        label={
          <Box>
            <Typography variant="body2" fontWeight={500}>
              Total volume changed
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Optional. Tick if this addition raised the batch&apos;s total liquid volume.
            </Typography>
          </Box>
        }
      />
      {showVolume && (
        <Stack direction="row" spacing={1}>
          <Controller
            name="volumeChange"
            control={control}
            render={({ field, fieldState }) => (
              <TextField
                value={field.value ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  field.onChange(val === '' ? null : Number(val));
                }}
                label="Volume change"
                type="number"
                fullWidth
                disabled={isPending}
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
                slotProps={{ htmlInput: { step: 0.01, min: 0 } }}
              />
            )}
          />
          {volumeUnits.length > 0 && (
            <Controller
              name="volumeChangeUnitId"
              control={control}
              render={({ field }) => (
                <TextField
                  select
                  SelectProps={{ native: true }}
                  value={field.value ?? ''}
                  onChange={(e) => {
                    const v = e.target.value;
                    field.onChange(v === '' ? null : Number(v));
                  }}
                  label="Unit"
                  disabled={isPending}
                  sx={{ minWidth: 110 }}
                >
                  <option value="" />
                  {volumeUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.abbreviation}
                    </option>
                  ))}
                </TextField>
              )}
            />
          )}
        </Stack>
      )}

      <Controller
        name="notes"
        control={control}
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            value={field.value ?? ''}
            label="Notes (optional)"
            multiline
            rows={2}
            fullWidth
            disabled={isPending}
            error={!!fieldState.error}
            helperText={fieldState.error?.message}
            slotProps={{ htmlInput: { maxLength: 10000 } }}
          />
        )}
      />

      <Alert severity="info" variant="outlined" sx={{ py: 0.5 }}>
        <Typography variant="caption">
          Logging step feeds with measured pre/post SG lets the app compute your batch ABV
          correctly.
        </Typography>
      </Alert>
    </Stack>
  );
}

export function CreateStepFeedDialog({ open, onClose, batchId }: CreateStepFeedDialogProps) {
  const methods = useForm<CreateStepFeed>({
    defaultValues: stepFeedDefaults(),
    resolver: zodResolver(createStepFeedSchema),
    mode: 'onChange',
  });

  const mutation = useCreateStepFeed({
    batchId,
    onSuccess: () => {
      methods.reset(stepFeedDefaults());
      onClose();
    },
  });

  const handleClose = () => {
    methods.reset(stepFeedDefaults());
    onClose();
  };

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    mutation.mutate(data);
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <FormProvider {...methods}>
        <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
          <DialogTitle>Add Step Feeding</DialogTitle>
          <DialogContent>
            {mutation.isError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Couldn’t save this entry. Check your connection and try again.
              </Alert>
            )}
            <StepFeedForm isPending={mutation.isPending} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={
                mutation.isPending || !methods.formState.isValid || !methods.formState.isDirty
              }
            >
              {mutation.isPending ? 'Adding...' : 'Add Step Feeding'}
            </Button>
          </DialogActions>
        </Box>
      </FormProvider>
    </Dialog>
  );
}
