import { useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from '@mui/material';
import dayjs from 'dayjs';
import type { BatchHydrometerAttachment } from '../../../../api/hydrometers';
import { useCalibrateAttachment } from './useBatchHydrometers';

const MIN_SG = 0.98;
const MAX_SG = 1.2;

interface Props {
  attachment: BatchHydrometerAttachment | null;
  onClose: () => void;
}

export function CalibrateDialog({ attachment, onClose }: Props) {
  const calibrate = useCalibrateAttachment();
  const [value, setValue] = useState('');
  const latest = attachment?.latest ?? null;
  const reference = Number(value);
  const valid = value.trim() !== '' && Number.isFinite(reference) && reference >= MIN_SG && reference <= MAX_SG;

  const close = () => {
    setValue('');
    calibrate.reset();
    onClose();
  };

  return (
    <Dialog open={attachment !== null} onClose={close} maxWidth="xs" fullWidth>
      <DialogTitle>Calibrate {attachment?.hydrometer.name}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Take a reading with your manual hydrometer and enter it below. Batch Journal shifts this
          hydrometer&apos;s readings for this batch by the difference (up to ±0.020). Raw readings are kept.
        </Typography>
        {latest && (
          <Typography variant="body2" sx={{ mb: 2 }}>
            Compared with its reading of <strong>{latest.specificGravityRaw.toFixed(3)}</strong> from{' '}
            {dayjs(latest.recordedAt).format('MMM D, h:mm A')}.
          </Typography>
        )}
        <TextField
          autoFocus
          fullWidth
          label="Manual hydrometer reading"
          placeholder="1.050"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          error={value.trim() !== '' && !valid}
          helperText={value.trim() !== '' && !valid ? `Enter a gravity between ${MIN_SG.toFixed(3)} and ${MAX_SG.toFixed(3)}` : ' '}
          slotProps={{ htmlInput: { inputMode: 'decimal' } }}
        />
        {calibrate.isError && <Alert severity="error">{calibrate.error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={close} disabled={calibrate.isPending}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!valid || !latest || calibrate.isPending}
          onClick={() =>
            attachment && latest &&
            calibrate.mutate(
              { attachmentId: attachment.id, referenceGravity: reference, at: latest.recordedAt },
              { onSuccess: close },
            )
          }
        >
          Calibrate
        </Button>
      </DialogActions>
    </Dialog>
  );
}
