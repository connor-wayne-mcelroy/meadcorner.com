import { useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  IconButton,
  Link,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import { BatteryStd, MoreVert, SignalCellularAlt } from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import type { Hydrometer } from '../../api/hydrometers';

dayjs.extend(relativeTime);

const BRAND_LABELS: Record<Hydrometer['brand'], string> = {
  rapt_pill: 'RAPT Pill',
  tilt: 'Tilt',
  ispindel: 'iSpindel',
  custom: 'Custom stream',
};

const STATUS_CHIPS: Record<
  Hydrometer['status'],
  { label: string; color: 'success' | 'default' | 'warning' }
> = {
  reporting: { label: 'Reporting', color: 'success' },
  waiting: { label: 'Waiting for a reading', color: 'default' },
  offline: { label: 'Offline', color: 'warning' },
};

// A rejection only matters if nothing good has arrived since: a stale one
// (a bench reading before brew day, say) shouldn't nag forever.
type RejectionFields = {
  lastReadingAt: string | null;
  lastRejectionAt?: string | null;
  lastRejectionReason?: string | null;
};

export function currentProblem(hydrometer: RejectionFields): string | null {
  if (!hydrometer.lastRejectionReason || !hydrometer.lastRejectionAt) return null;
  if (
    hydrometer.lastReadingAt &&
    dayjs(hydrometer.lastReadingAt).isAfter(hydrometer.lastRejectionAt)
  )
    return null;
  return hydrometer.lastRejectionReason;
}

// Says when, so a device that's still reporting bad readings isn't mistaken
// for one that has gone quiet.
export function problemMessage(hydrometer: RejectionFields): string | null {
  const problem = currentProblem(hydrometer);
  if (!problem) return null;
  return `A reading ${dayjs(hydrometer.lastRejectionAt!).fromNow()} wasn't saved: ${problem}`;
}

type Props = {
  hydrometer: Hydrometer;
  onRename: (hydrometer: Hydrometer) => void;
  onArchive: (hydrometer: Hydrometer) => void;
  onRestore: (hydrometer: Hydrometer) => void;
};

export function HydrometerCard({ hydrometer, onRename, onArchive, onRestore }: Props) {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const status = STATUS_CHIPS[hydrometer.status];
  const problem = problemMessage(hydrometer);
  const archived = hydrometer.archivedAt !== null;

  const closeMenuThen = (action: () => void) => () => {
    setMenuAnchor(null);
    action();
  };

  return (
    <Card sx={{ mb: 1, opacity: archived ? 0.7 : 1 }}>
      <CardContent>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }} noWrap>
              {hydrometer.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {BRAND_LABELS[hydrometer.brand]}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
            {archived ? (
              <Chip label="Archived" size="small" />
            ) : (
              <Chip label={status.label} color={status.color} size="small" />
            )}
            <IconButton
              aria-label={`Actions for ${hydrometer.name}`}
              onClick={(event) => setMenuAnchor(event.currentTarget)}
              size="small"
            >
              <MoreVert fontSize="small" />
            </IconButton>
          </Box>
        </Box>

        <Stack
          direction="row"
          spacing={2}
          sx={{ mt: 1.5, flexWrap: 'wrap', rowGap: 1 }}
          alignItems="center"
        >
          <Typography variant="body2" color="text.secondary">
            {hydrometer.lastReadingAt
              ? `Last reading ${dayjs(hydrometer.lastReadingAt).fromNow()}`
              : 'No readings yet'}
          </Typography>
          {hydrometer.lastBattery !== null && (
            <Box sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
              <BatteryStd fontSize="small" sx={{ mr: 0.5 }} />
              <Typography variant="body2">{Math.round(hydrometer.lastBattery)}%</Typography>
            </Box>
          )}
          {hydrometer.lastRssi !== null && (
            <Box sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
              <SignalCellularAlt fontSize="small" sx={{ mr: 0.5 }} />
              <Typography variant="body2">{hydrometer.lastRssi} dBm</Typography>
            </Box>
          )}
        </Stack>

        {hydrometer.currentAttachment && (
          <Typography variant="body2" sx={{ mt: 1 }}>
            Feeding{' '}
            <Link component={RouterLink} to={`/batches/${hydrometer.currentAttachment.batchId}`}>
              {hydrometer.currentAttachment.batchName}
            </Link>
          </Typography>
        )}

        {problem && !archived && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            {problem}
          </Alert>
        )}
      </CardContent>

      <Menu anchorEl={menuAnchor} open={menuAnchor !== null} onClose={() => setMenuAnchor(null)}>
        <MenuItem onClick={closeMenuThen(() => onRename(hydrometer))}>
          <ListItemText>Rename</ListItemText>
        </MenuItem>
        {archived ? (
          <MenuItem onClick={closeMenuThen(() => onRestore(hydrometer))}>
            <ListItemText>Restore</ListItemText>
          </MenuItem>
        ) : (
          <MenuItem onClick={closeMenuThen(() => onArchive(hydrometer))}>
            <ListItemText>Archive</ListItemText>
          </MenuItem>
        )}
      </Menu>
    </Card>
  );
}
