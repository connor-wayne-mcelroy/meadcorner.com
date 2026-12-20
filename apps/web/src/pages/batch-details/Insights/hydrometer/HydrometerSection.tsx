import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { Sensors } from '@mui/icons-material';
import type { BatchHydrometerAttachment } from '../../../../api/hydrometers';
import type { TemperatureUnit } from '../../../../schemas/temperatureReadings';
import { ConfirmDialog } from '../../../../components/ConfirmDialog';
import { useErrorSnackbar } from '../../../../hooks/useErrorSnackbar';
import { useHydrometers } from '../../../hydrometers/useHydrometers';
import { CalibrateDialog } from './CalibrateDialog';
import { ConnectHydrometerDialog } from './ConnectHydrometerDialog';
import { HydrometerChart, type ManualTemperature } from './HydrometerChart';
import { HydrometerTile } from './HydrometerTile';
import dayjs from 'dayjs';
import { journalEntriesFor, useLogToJournal } from './useLogToJournal';
import { useBatchHydrometerReadings, useDetachHydrometer } from './useBatchHydrometers';

interface Props {
  batch: { id: number; name: string; startDate: string };
  // measuredAt is the Journal reading's own time when a step feed absorbed it.
  manualReadings: { date: string; specificGravity: number; measuredAt?: string }[];
  manualTemperatures?: ManualTemperature[];
}

export function HydrometerSection({ batch, manualReadings, manualTemperatures = [] }: Props) {
  const { data, isPending, error } = useBatchHydrometerReadings(batch.id);
  const detach = useDetachHydrometer();
  const logToJournal = useLogToJournal(batch.id);
  const { showError, ErrorSnackbar } = useErrorSnackbar();
  const [unit, setUnit] = useState<TemperatureUnit>('F');
  const [connectOpen, setConnectOpen] = useState(false);
  const [calibrating, setCalibrating] = useState<BatchHydrometerAttachment | null>(null);
  const [detaching, setDetaching] = useState<BatchHydrometerAttachment | null>(null);
  const [logging, setLogging] = useState<BatchHydrometerAttachment | null>(null);

  const { data: hydrometers } = useHydrometers();

  const attachments = data?.attachments ?? [];
  const open = attachments.filter((a) => a.endedAt === null);

  // Only for people who have set up a hydrometer (or whose batch already has
  // device data), so batches without one aren't cluttered with a connect prompt.
  const hasHydrometers = (hydrometers?.length ?? 0) > 0;
  if (!hasHydrometers && attachments.length === 0) return null;

  const entries = logging && journalEntriesFor(logging, unit);
  const logValues = entries
    ? entries.temperature
      ? `${entries.gravity.specificGravity.toFixed(3)} and ${entries.temperature.temperature.toFixed(1)}°${entries.temperature.unit}`
      : entries.gravity.specificGravity.toFixed(3)
    : '';

  // The Journal already has a gravity reading at the device reading's time.
  const isLogged = (attachment: BatchHydrometerAttachment) => {
    const at = attachment.latest && new Date(attachment.latest.recordedAt).getTime();
    return !!at && manualReadings.some((r) => new Date(r.measuredAt ?? r.date).getTime() === at);
  };

  return (
    <Paper elevation={1} sx={{ p: 3, mb: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Sensors sx={{ mr: 1, color: 'primary.main' }} />
          <Typography variant="h6">Hydrometer</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {attachments.length > 0 && (
            <ToggleButtonGroup
              size="small"
              exclusive
              value={unit}
              onChange={(_, next: TemperatureUnit | null) => next && setUnit(next)}
              aria-label="Temperature unit"
            >
              <ToggleButton value="F">°F</ToggleButton>
              <ToggleButton value="C">°C</ToggleButton>
            </ToggleButtonGroup>
          )}
          <Button variant={open.length === 0 ? 'contained' : 'outlined'} size="small" onClick={() => setConnectOpen(true)}>
            Connect a hydrometer
          </Button>
        </Box>
      </Box>

      {isPending && <CircularProgress size={24} />}
      {error && <Alert severity="error">Couldn&apos;t load hydrometer readings.</Alert>}

      {data && attachments.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          Connect a RAPT Pill, Tilt, iSpindel or other hydrometer and Batch Journal records this batch&apos;s gravity and temperature automatically.
        </Typography>
      )}

      {open.length > 0 && (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: open.length > 1 ? '1fr 1fr' : '1fr' }, gap: 2, mb: 3 }}>
          {open.map((attachment) => (
            <HydrometerTile
              key={attachment.id}
              attachment={attachment}
              unit={unit}
              logged={isLogged(attachment)}
              onCalibrate={setCalibrating}
              onLog={setLogging}
              onDetach={setDetaching}
            />
          ))}
        </Box>
      )}

      {attachments.length > 0 && (
        <HydrometerChart attachments={attachments} manualReadings={manualReadings} manualTemperatures={manualTemperatures} unit={unit} bucketSeconds={data?.bucketSeconds ?? null} />
      )}

      <ConnectHydrometerDialog open={connectOpen} onClose={() => setConnectOpen(false)} batch={batch} />
      <CalibrateDialog attachment={calibrating} onClose={() => setCalibrating(null)} />
      <ConfirmDialog
        open={detaching !== null}
        title={`Detach ${detaching?.hydrometer.name ?? 'hydrometer'}?`}
        description="It stops recording to this batch. Readings it already recorded stay on the batch."
        confirmText="Detach"
        isSubmitting={detach.isPending}
        onClose={() => setDetaching(null)}
        onConfirm={() =>
          detaching &&
          detach.mutate(
            { hydrometerId: detaching.hydrometer.id, attachmentId: detaching.id },
            {
              onError: (err) => showError(err.message),
              onSettled: () => setDetaching(null),
            },
          )
        }
      />
      <ConfirmDialog
        open={!!entries}
        title="Log to Journal?"
        description={entries ? `Adds ${logValues} from ${dayjs(entries.gravity.date).format('MMM D, h:mm A')} to this batch's Journal. Journal readings count toward batch stats.` : undefined}
        confirmText="Log"
        confirmColor="primary"
        isSubmitting={logToJournal.isPending}
        onClose={() => setLogging(null)}
        onConfirm={() =>
          entries &&
          logToJournal.mutate(entries, {
            onError: (err) => showError(err.message),
            onSettled: () => setLogging(null),
          })
        }
      />
      {ErrorSnackbar}
    </Paper>
  );
}
