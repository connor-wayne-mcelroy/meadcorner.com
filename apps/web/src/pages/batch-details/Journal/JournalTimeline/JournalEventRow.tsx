import { Box, Avatar, Chip, Divider, Slide, Rating, Typography, useTheme } from '@mui/material';
import type { ReactNode } from 'react';
import type { JournalEvent } from './index';

interface EventConfig {
  icon: ReactNode;
  color: string;
  bgColor: string;
  label: string;
  description: () => ReactNode;
  photoUrl?: () => string;
  caption?: () => string | undefined;
  rating?: () => number;
  // False for entries with nothing to open (hydrometer attach/detach).
  interactive?: boolean;
}

interface JournalEventRowProps {
  event: JournalEvent;
  index: number;
  config: EventConfig;
  onClick: (event: JournalEvent) => void;
}

export function JournalEventRow({ event, index, config, onClick }: JournalEventRowProps) {
  const theme = useTheme();
  const interactive = config.interactive !== false;
  return (
    <Slide direction="up" in timeout={150 + Math.min(index, 5) * 20}>
      <Box
        sx={{
          width: '100%',
          minWidth: 0,
        }}
      >
        <Box
          sx={{
            py: 1.75,
            borderBottom: 1,
            borderColor: 'divider',
            overflowWrap: 'anywhere',
            transition: 'background-color 120ms',
            ...(interactive && {
              cursor: 'pointer',
              '&:hover': {
                backgroundColor: 'action.hover',
              },
            }),
          }}
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          onKeyDown={(e) => {
            if (
              interactive &&
              e.target === e.currentTarget &&
              (e.key === 'Enter' || e.key === ' ')
            ) {
              e.preventDefault();
              onClick(event);
            }
          }}
          onClick={interactive ? () => onClick(event) : undefined}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              mb: 1,
            }}
          >
            <Box
              sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', minWidth: 0 }}
            >
              <Avatar
                sx={{
                  bgcolor: config.bgColor,
                  color: config.color,
                  width: 32,
                  height: 32,
                }}
              >
                {config.icon}
              </Avatar>
              <Chip
                label={config.label}
                size="small"
                sx={{
                  bgcolor: config.bgColor,
                  color: config.color,
                  fontWeight: 500,
                }}
              />
            </Box>
          </Box>
          <Divider sx={{ my: 1 }} />
          <Typography
            component="div"
            variant="body2"
            sx={{
              color: theme.palette.text.primary,
              lineHeight: 1.4,
              display: 'flex',
              flexDirection: 'column',
              gap: 1,
              whiteSpace: 'pre-line',
              // Long unbroken names (a device called BasementTilt) wrap rather than clip.
              overflowWrap: 'anywhere',
            }}
          >
            {event.type === 'tasting-note' && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Rating
                  value={config.rating?.() || 0}
                  readOnly
                  size="small"
                  sx={{
                    color: theme.palette.warning.main,
                    opacity: 0.9,
                  }}
                />
              </Box>
            )}
            {config.description()}
          </Typography>
          {event.type === 'photo' && config.photoUrl && (
            <Box sx={{ mt: 1, textAlign: 'center' }}>
              <img
                src={config.photoUrl()}
                alt={config.caption?.() || 'Batch photo'}
                style={{
                  maxWidth: '100%',
                  maxHeight: 240,
                  objectFit: 'cover',
                  borderRadius: 4,
                }}
              />
            </Box>
          )}
        </Box>
      </Box>
    </Slide>
  );
}
