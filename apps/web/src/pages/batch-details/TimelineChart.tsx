import { Box, Typography, Paper } from '@mui/material';
import { Timeline, TimelineItem, TimelineSeparator, TimelineConnector, TimelineContent, TimelineDot } from '@mui/lab';
import { Science, PhotoCamera, Add } from '@mui/icons-material';
import React from 'react';
import { formatDate } from '../../utils/formatDate';
import type { Photo } from '../../api/photos';
import type { Reading } from '../../api/readings';
import type { NutrientAddition } from '../../api/nutrientAdditions';

interface TimelineChartWithMinimal {
  readings: Reading[];
  additions: NutrientAddition[];
  photos: Photo[];
  minimal?: boolean;
  alignRight?: boolean;
}

export function TimelineChart({ readings, additions, photos, minimal, alignRight }: TimelineChartWithMinimal) {
  // Combine all events and sort by date
  const events = [
    ...readings.map(reading => ({
      type: 'reading' as const,
      date: new Date(reading.date),
      data: reading
    })),
    ...additions.map(addition => ({
      type: 'addition' as const,
      date: new Date(addition.date),
      data: addition
    })),
    ...photos.filter(photo => photo.date).map(photo => ({
      type: 'photo' as const,
      date: new Date(photo.date!),
      data: photo
    }))
  ].sort((a, b) => a.date.getTime() - b.date.getTime());

  const getEventIcon = (type: 'reading' | 'addition' | 'photo') => {
    switch (type) {
      case 'reading':
        return <Science />;
      case 'addition':
        return <Add />;
      case 'photo':
        return <PhotoCamera />;
    }
  };

  const getEventContent = (event: typeof events[0]) => {
    switch (event.type) {
      case 'reading':
        return (
          <Box>
            <Typography variant="subtitle2">Specific Gravity Reading</Typography>
            <Typography variant="body2">SG: {event.data.specificGravity}</Typography>
          </Box>
        );
      case 'addition':
        return (
          <Box>
            <Typography variant="subtitle2">Nutrient Added</Typography>
            <Typography variant="body2">
              {event.data.ingredientName} ({event.data.amount} {event.data.unitName})
            </Typography>
            {event.data.note && (
              <Typography variant="body2" color="text.secondary">
                {event.data.note}
              </Typography>
            )}
          </Box>
        );
      case 'photo':
        return (
          <Box>
            <Typography variant="subtitle2">Photo</Typography>
            {event.data.caption && (
              <Typography variant="body2">{event.data.caption}</Typography>
            )}
            <Box
              component="img"
              src={event.data.url}
              alt={event.data.caption || 'Batch photo'}
              sx={{
                width: '100%',
                maxWidth: 200,
                height: 'auto',
                mt: 1,
                borderRadius: 1
              }}
            />
          </Box>
        );
    }
  };

  const content = (
    <React.Fragment>
      <Timeline position={alignRight ? 'right' : 'left'}>
        {events.map((event, index) => (
          <TimelineItem key={`${event.type}-${index}`}>
            {alignRight ? (
              <Box sx={{ display: 'flex', flexDirection: 'row' }}>
                <TimelineContent sx={{ textAlign: 'right', pr: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    {formatDate(event.date)}
                  </Typography>
                  {getEventContent(event)}
                </TimelineContent>
                <TimelineSeparator>
                  <TimelineDot color={
                    event.type === 'reading' ? 'primary' :
                      event.type === 'addition' ? 'success' :
                        'warning'
                  }>
                    {getEventIcon(event.type)}
                  </TimelineDot>
                  {index < events.length - 1 && <TimelineConnector />}
                </TimelineSeparator>
              </Box>
            ) : (
              <>
                <TimelineSeparator>
                  <TimelineDot color={
                    event.type === 'reading' ? 'primary' :
                      event.type === 'addition' ? 'success' :
                        'warning'
                  }>
                    {getEventIcon(event.type)}
                  </TimelineDot>
                  {index < events.length - 1 && <TimelineConnector />}
                </TimelineSeparator>
                <TimelineContent>
                  <Typography variant="caption" color="text.secondary">
                    {formatDate(event.date)}
                  </Typography>
                  {getEventContent(event)}
                </TimelineContent>
              </>
            )}
          </TimelineItem>
        ))}
      </Timeline>
    </React.Fragment>
  );

  if (minimal) {
    return <Box sx={{ px: 0, py: 0 }}>{content}</Box>;
  }
  return <Paper sx={{ p: 3 }}>{content}</Paper>;
} 
