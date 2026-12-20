import { Paper, Typography, Box, Divider } from '@mui/material';
import { Science } from '@mui/icons-material';
import { ActivityEvent } from './ActivityEvent';
import { formatDate } from '../../../utils/formatDate';
import type { PublicBatch } from '../../../api/batches';

interface RecentActivityProps {
  batch: PublicBatch;
  inline?: boolean;
}

export function RecentActivity({ batch, inline = false }: RecentActivityProps) {
  // Sort all events by date. Server payload uses different date field names
  // (readingDate, addedAt) and some bottling fields can be null. Normalize
  // each branch to the ActivityEvent shape before merging.
  const events = [
    ...batch.readings.map(r => ({ ...r, date: r.readingDate, type: 'reading' as const })),
    ...batch.phReadings.map(r => ({ ...r, date: r.readingDate, type: 'ph-reading' as const })),
    ...batch.additions.map(a => ({ ...a, date: a.addedAt, type: 'addition' as const })),
    ...batch.photos.map(p => ({ ...p, type: 'photo' as const })),
    ...batch.tastingNotes.map(n => ({ ...n, rating: n.rating ?? 0, type: 'tasting-note' as const })),
    ...batch.notes.map(n => ({ ...n, type: 'note' as const })),
    ...batch.bottlings.map(b => ({
      ...b,
      bottleCount: b.bottleCount ?? 0,
      bottleSize: b.bottleSize ?? 0,
      carbonationTypeId: b.carbonationTypeId ?? 0,
      unitAbbreviation: b.unitAbbreviation ?? '',
      type: 'bottling' as const,
    }))
  ]
    .filter((event): event is typeof event & { date: string } => Boolean(event.date)) // Type guard to ensure date is defined
    .sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateB - dateA; // Sort in descending order (newest first)
    });

  // Group events by date
  const groupEventsByDate = () => {
    const groups: { [key: string]: typeof events } = {};

    events.forEach(event => {
      const date = formatDate(event.date);
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(event);
    });

    return groups;
  };

  const groupedEvents = groupEventsByDate();

  const content = (
    <Box sx={inline ? {} : { mt: 2 }}>
      {Object.entries(groupedEvents).map(([date, dayEvents]) => (
        <Box key={date} sx={{ mb: 3 }}>
          <Typography
            variant="h6"
            sx={{
              mb: 2,
              color: 'text.primary',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 1
            }}
          >
            {date}
          </Typography>
          {dayEvents.map((event, index) => (
            <Box key={`${event.type}-${index}`}>
              <ActivityEvent event={event} />
              {index < dayEvents.length - 1 && <Divider sx={{ my: 2 }} />}
            </Box>
          ))}
        </Box>
      ))}
    </Box>
  );

  if (inline) {
    return content;
  }

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
        <Science sx={{ mr: 1 }} /> Recent Activity
      </Typography>
      {content}
    </Paper>
  );
} 