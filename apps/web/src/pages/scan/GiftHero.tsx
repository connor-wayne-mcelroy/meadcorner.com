import { Box, Typography, Chip, useTheme, alpha } from '@mui/material';
import { LocalDrink, Percent, AccessTime, CalendarToday } from '@mui/icons-material';
import { formatDate } from '../../utils/formatDate';
import { formatVolumeDisplay } from '../../utils/volumeUtils';
import type { Unit } from '../../api/units';
import { summarizeReadings } from '@meadcorner/brewing/readingSummary';

function getBatchAge(startDate: string): string {
  const start = new Date(startDate);
  const now = new Date();
  const diffMs = now.getTime() - start.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays < 1) return 'Today';
  return `${diffDays} day${diffDays === 1 ? '' : 's'}`;
}

interface GiftHeroProps {
  name: string;
  description: string | null;
  gallons: number;
  startDate: string;
  readings?: Array<{ date: string; specificGravity: number; isFinal?: boolean }>;
  /** Brewer's preferred volume unit. Omitted falls back to gallons. */
  unit?: Partial<Unit>;
}

export function GiftHero({ name, description, gallons, startDate, readings = [], unit }: GiftHeroProps) {
  const theme = useTheme();

  const abv = summarizeReadings(readings)?.abv;

  return (
    <Box
      sx={{
        position: 'relative',
        bgcolor: 'background.paper',
        borderBottom: `1px solid ${theme.palette.divider}`,
        py: { xs: 4, md: 5 },
        px: 2
      }}
    >
      <Box
        sx={{
          maxWidth: 'lg',
          mx: 'auto',
          px: { xs: 2, md: 4 }
        }}
      >
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontWeight: 600,
              color: 'text.primary',
              mb: 2
            }}
          >
            {name}
          </Typography>
          {description && (
            <Typography
              variant="body1"
              sx={{
                color: 'text.secondary',
                maxWidth: '600px',
                mx: 'auto',
                fontSize: '1.1rem',
                lineHeight: 1.6
              }}
            >
              {description}
            </Typography>
          )}
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1.5,
            justifyContent: 'center',
            alignItems: 'center'
          }}
        >
          <Chip
            size="medium"
            icon={<LocalDrink sx={{ fontSize: 18 }} />}
            label={formatVolumeDisplay(gallons, unit as Unit | undefined)}
            sx={{
              bgcolor: alpha(theme.palette.primary.main, 0.12),
              color: 'text.primary',
              fontWeight: 500,
              '& .MuiChip-icon': { color: 'primary.main' }
            }}
          />
          <Chip
            size="medium"
            icon={<CalendarToday sx={{ fontSize: 18 }} />}
            label={`Started ${formatDate(startDate)}`}
            sx={{
              bgcolor: alpha(theme.palette.primary.main, 0.12),
              color: 'text.primary',
              fontWeight: 500,
              '& .MuiChip-icon': { color: 'primary.main' }
            }}
          />
          <Chip
            size="medium"
            icon={<AccessTime sx={{ fontSize: 18 }} />}
            label={`Aged ${getBatchAge(startDate)}`}
            sx={{
              bgcolor: alpha(theme.palette.primary.main, 0.12),
              color: 'text.primary',
              fontWeight: 500,
              '& .MuiChip-icon': { color: 'primary.main' }
            }}
          />
          {abv !== null && abv !== undefined && (
            <Chip
              size="medium"
              icon={<Percent sx={{ fontSize: 18 }} />}
              label={`${abv.toFixed(1)}% ABV`}
              sx={{
                bgcolor: alpha(theme.palette.primary.main, 0.12),
                color: 'text.primary',
                fontWeight: 500,
                '& .MuiChip-icon': { color: 'primary.main' }
              }}
            />
          )}
        </Box>
      </Box>
    </Box>
  );
}
