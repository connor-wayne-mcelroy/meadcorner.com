import { Chip, Tooltip } from '@mui/material';
import {
  describeFermentationStatus,
  formatFermentationStatusLabel,
  type FermentationStatus,
} from '../utils/fermentationStatus';

interface FermentationStatusChipProps {
  status: FermentationStatus | null | undefined;
  fermentationCompleted: boolean;
  size?: 'small' | 'medium';
}

// "Stalled · no drop in 4 days", with what that means in a tooltip. Renders
// nothing when there is no status to show.
//
// The chip takes focus so the tooltip opens for a keyboard user too, and the
// tooltip describes the chip rather than naming it: by default it would
// replace the chip's accessible name with the explanation, and a screen
// reader would never hear the status itself.
export function FermentationStatusChip({ status, fermentationCompleted, size = 'medium' }: FermentationStatusChipProps) {
  const display = describeFermentationStatus(status, fermentationCompleted);
  if (!display) return null;

  const tooltip = display.staleness ? `${display.explanation} ${display.staleness}` : display.explanation;

  return (
    <Tooltip title={tooltip} arrow describeChild>
      <Chip
        label={formatFermentationStatusLabel(display)}
        tabIndex={0}
        color={display.color}
        size={size}
        // A long label ("… last reading 10 days ago") wraps inside a narrow
        // grid cell rather than overflowing it.
        sx={{
          fontWeight: 500,
          maxWidth: '100%',
          height: 'auto',
          minHeight: size === 'small' ? 24 : 32,
          '& .MuiChip-label': { whiteSpace: 'normal', textAlign: 'center' },
        }}
      />
    </Tooltip>
  );
}
