import { Alert, Box, Button, Card, CardContent, Chip, Stack, Typography } from '@mui/material';
import { BatteryStd } from '@mui/icons-material';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import type { BatchHydrometerAttachment } from '../../../../api/hydrometers';
import type { TemperatureUnit } from '../../../../schemas/temperatureReadings';
import { convertTemp } from '../../../../utils/temperature';
import { problemMessage } from '../../../hydrometers/HydrometerCard';

dayjs.extend(relativeTime);

const STATUS: Record<BatchHydrometerAttachment['hydrometer']['status'], { label: string; color: 'success' | 'default' | 'warning' }> = {
  reporting: { label: 'Reporting', color: 'success' },
  waiting: { label: 'Waiting for a reading', color: 'default' },
  offline: { label: 'Offline', color: 'warning' },
};

export function formatGravityChange(change: { specificGravity: number; since: string }, latestAt: string): string {
  // Round the magnitude, then sign it only if anything is left, so a drift of
  // -0.0002 reads ±0.000 (not −0.000) and drops round the same as rises.
  const magnitude = Math.round(Math.abs(change.specificGravity) * 1000) / 1000;
  const sign = magnitude === 0 ? '±' : change.specificGravity > 0 ? '+' : '−';
  const span = dayjs(latestAt).from(change.since, true);
  return `${sign}${magnitude.toFixed(3)} over ${span}`;
}

interface Props {
  attachment: BatchHydrometerAttachment;
  unit: TemperatureUnit;
  // True once the latest reading is already in the Journal.
  logged: boolean;
  onCalibrate: (attachment: BatchHydrometerAttachment) => void;
  onLog: (attachment: BatchHydrometerAttachment) => void;
  onDetach: (attachment: BatchHydrometerAttachment) => void;
}

export function HydrometerTile({ attachment, unit, logged, onCalibrate, onLog, onDetach }: Props) {
  const { hydrometer, latest, change24h, gravityOffset } = attachment;
  const status = STATUS[hydrometer.status];
  // Only while it feeds this batch: an old attachment's warning isn't this batch's problem.
  const problem = attachment.endedAt ? null : problemMessage(hydrometer);

  return (
    <Card variant="outlined">
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }} noWrap>{hydrometer.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {latest ? `Last reading ${dayjs(latest.recordedAt).fromNow()}` : 'No readings since it was attached'}
            </Typography>
          </Box>
          <Chip size="small" label={status.label} color={status.color} />
        </Box>

        {latest && (
          <Stack direction="row" spacing={4} sx={{ mt: 2, flexWrap: 'wrap', rowGap: 1 }} alignItems="baseline">
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>{latest.specificGravity.toFixed(3)}</Typography>
              <Typography variant="caption" color="text.secondary">
                Gravity{gravityOffset !== 0 ? ` (calibrated ${gravityOffset > 0 ? '+' : '−'}${Math.abs(gravityOffset).toFixed(3)})` : ''}
              </Typography>
            </Box>
            {latest.temperatureC !== null && (
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {convertTemp(latest.temperatureC, 'C', unit).toFixed(1)}°{unit}
                </Typography>
                <Typography variant="caption" color="text.secondary">Temperature</Typography>
              </Box>
            )}
          </Stack>
        )}

        <Stack direction="row" spacing={2} sx={{ mt: 1.5, flexWrap: 'wrap', rowGap: 1, color: 'text.secondary' }} alignItems="center">
          {change24h && latest && (
            <Typography variant="body2">{formatGravityChange(change24h, latest.recordedAt)}</Typography>
          )}
          {hydrometer.lastBattery !== null && (
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <BatteryStd fontSize="small" sx={{ mr: 0.5 }} />
              <Typography variant="body2">{Math.round(hydrometer.lastBattery)}%</Typography>
            </Box>
          )}
        </Stack>

        {problem && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            {problem}
          </Alert>
        )}

        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          <Button size="small" variant="outlined" onClick={() => onCalibrate(attachment)} disabled={!latest}>
            Calibrate
          </Button>
          <Button size="small" variant="outlined" onClick={() => onLog(attachment)} disabled={!latest || logged}>
            {logged ? 'Logged' : 'Log to Journal'}
          </Button>
          <Button size="small" color="inherit" onClick={() => onDetach(attachment)}>
            Detach
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
