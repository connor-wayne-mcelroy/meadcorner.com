import { useState, type ReactElement } from 'react';
import { Box, Chip, alpha, useTheme, type Theme } from '@mui/material';
import Sensors from '@mui/icons-material/Sensors';
import { Icons } from '../../../../components/Icons';
import type { JournalEvent } from './index';

export type JournalEventType = JournalEvent['type'];

type FilterOption = {
  label: string;
  icon: ReactElement;
  color: (theme: Theme) => string;
};

// One chip per entry type the timeline renders. Typed as a Record so a new
// JournalEvent type fails to compile until it gets a chip here.
const FILTER_OPTIONS: Record<JournalEventType, FilterOption> = {
  reading: { label: 'SG Readings', icon: <Icons.reading fontSize="small" />, color: t => t.palette.primary.main },
  'ph-reading': { label: 'pH Readings', icon: <Icons.phReading fontSize="small" />, color: t => t.palette.info.main },
  'temperature-reading': { label: 'Temperatures', icon: <Icons.temperature fontSize="small" />, color: t => t.palette.info.main },
  ingredient: { label: 'Ingredients', icon: <Icons.ingredients fontSize="small" />, color: t => t.palette.success.main },
  'step-feed': { label: 'Step Feeds', icon: <Icons.reading fontSize="small" />, color: t => t.palette.success.main },
  photo: { label: 'Photos', icon: <Icons.photos fontSize="small" />, color: t => t.palette.info.main },
  'tasting-note': { label: 'Tastings', icon: <Icons.star fontSize="small" />, color: t => t.palette.warning.main },
  note: { label: 'Notes', icon: <Icons.notes fontSize="small" />, color: t => t.palette.info.main },
  bottling: { label: 'Bottlings', icon: <Icons.bottle fontSize="small" />, color: t => t.palette.info.main },
  hydrometer: { label: 'Hydrometer', icon: <Sensors fontSize="small" />, color: t => t.palette.primary.main },
};

export const JOURNAL_FILTER_TYPES = Object.keys(FILTER_OPTIONS) as JournalEventType[];

export function filterJournalEvents<E extends { type: JournalEventType }>(
  events: E[],
  activeFilters: readonly JournalEventType[],
): E[] {
  if (activeFilters.length === 0) return events;
  return events.filter(event => activeFilters.includes(event.type));
}

export function useJournalFilterBar() {
  const theme = useTheme();
  const [activeFilters, setActiveFilters] = useState<JournalEventType[]>([]);

  const toggleFilter = (filterType: JournalEventType) => {
    setActiveFilters(current =>
      current.includes(filterType)
        ? current.filter(f => f !== filterType)
        : [...current, filterType],
    );
  };

  const FilterBar = () => (
    <Box sx={{ mb: 3, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
      {JOURNAL_FILTER_TYPES.map(type => {
        const option = FILTER_OPTIONS[type];
        const color = option.color(theme);
        const active = activeFilters.includes(type);
        return (
          <Chip
            key={type}
            label={option.label}
            icon={option.icon}
            onClick={() => toggleFilter(type)}
            aria-pressed={active}
            sx={{
              borderColor: alpha(color, 0.3),
              color: active ? 'white' : color,
              bgcolor: active ? color : 'transparent',
              '&:hover': {
                bgcolor: active ? alpha(color, 0.8) : alpha(color, 0.1),
                borderColor: color,
              },
              transition: 'all 0.2s ease-in-out',
              fontWeight: 500,
            }}
          />
        );
      })}
    </Box>
  );

  return { FilterBar, activeFilters, toggleFilter } as const;
}
