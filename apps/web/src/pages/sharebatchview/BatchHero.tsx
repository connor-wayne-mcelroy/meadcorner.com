import { Box, Typography, Chip, useTheme, alpha } from '@mui/material';
import { LocalDrink, Percent, AccessTime, CalendarToday } from '@mui/icons-material';
import { formatDate } from '../../utils/formatDate';
import { formatVolumeDisplay } from '../../utils/volumeUtils';
import { summarizeReadings } from '@meadcorner/brewing/readingSummary';
import type { Unit } from '../../api/units';
import { OwnerBadge, type OwnerBadgeProps } from '../../components/OwnerBadge';

function getBatchAge(startDate: string): string {
  const start = new Date(startDate);
  const now = new Date();
  const diffMs = now.getTime() - start.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays < 1) return 'Today';
  return `${diffDays} day${diffDays === 1 ? '' : 's'}`;
}

interface BatchHeroProps {
  name: string;
  description: string | null;
  gallons: number;
  startDate: string;
  readings?: Array<{ date: string; specificGravity: number; isFinal?: boolean }>;
  unit?: Partial<Unit>;
  rightAction?: React.ReactNode;
  owner?: OwnerBadgeProps['owner'];
}

export function BatchHero({ name, description, gallons, startDate, readings = [], unit, rightAction, owner }: BatchHeroProps) {
  const theme = useTheme();

  const abv = summarizeReadings(readings)?.abv;

  return (
    <Box
      sx={{
        position: 'relative',
        bgcolor: 'background.paper',
        borderBottom: `1px solid ${theme.palette.divider}`,
        py: { xs: 3, md: 4 },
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
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, alignItems: { xs: 'flex-start', sm: 'center' } }}>
          <Box sx={{ flex: 1 }}>
            <Typography
              variant="h4"
              component="h1"
              sx={{
                fontWeight: 500,
                color: 'text.primary',
                mb: 1
              }}
            >
              {name}
            </Typography>
            {owner !== undefined && (
              <OwnerBadge owner={owner} size="sm" sx={{ mb: description ? 1 : 0 }} />
            )}
            {description && (
              <Typography
                variant="body1"
                sx={{
                  color: 'text.secondary',
                  maxWidth: '600px'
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
              gap: 1,
              alignItems: 'center'
            }}
          >
            <Chip
              size="small"
              icon={<LocalDrink sx={{ fontSize: 16 }} />}
              label={formatVolumeDisplay(gallons, unit as Unit | undefined)}
              sx={{
                bgcolor: alpha(theme.palette.primary.main, 0.08),
                color: 'text.primary',
                '& .MuiChip-icon': { color: 'primary.main' }
              }}
            />
            <Chip
              size="small"
              icon={<CalendarToday sx={{ fontSize: 16 }} />}
              label={formatDate(startDate)}
              sx={{
                bgcolor: alpha(theme.palette.primary.main, 0.08),
                color: 'text.primary',
                '& .MuiChip-icon': { color: 'primary.main' }
              }}
            />
            <Chip
              size="small"
              icon={<AccessTime sx={{ fontSize: 16 }} />}
              label={getBatchAge(startDate)}
              sx={{
                bgcolor: alpha(theme.palette.primary.main, 0.08),
                color: 'text.primary',
                '& .MuiChip-icon': { color: 'primary.main' }
              }}
            />
            {abv !== null && abv !== undefined && (
              <Chip
                size="small"
                icon={<Percent sx={{ fontSize: 16 }} />}
                label={abv.toFixed(2)}
                sx={{
                  bgcolor: alpha(theme.palette.primary.main, 0.08),
                  color: 'text.primary',
                  '& .MuiChip-icon': { color: 'primary.main' }
                }}
              />
            )}
          </Box>
          {rightAction && (
            <Box sx={{ ml: 'auto' }}>
              {rightAction}
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}
