import { Box, Typography, Rating } from '@mui/material';
import { getResizedUrl } from '../../../utils/imageUtils';
import { EventIcon } from './EventIcon';

type EventType = 'reading' | 'ph-reading' | 'addition' | 'photo' | 'tasting-note' | 'note' | 'bottling';

interface BaseEvent {
  type: EventType;
  date: string;
}

interface ReadingEvent extends BaseEvent {
  type: 'reading';
  specificGravity: number;
  isFinal?: boolean;
  notes?: string | null;
}

interface PhReadingEvent extends BaseEvent {
  type: 'ph-reading';
  phValue: number;
  notes?: string | null;
}

interface AdditionEvent extends BaseEvent {
  type: 'addition';
  amount: number;
  unitName: string;
  ingredientName: string;
  note?: string | null;
}

interface PhotoEvent extends BaseEvent {
  type: 'photo';
  url: string;
  caption?: string | null;
}

interface TastingNoteEvent extends BaseEvent {
  type: 'tasting-note';
  rating: number;
  notes?: string | null;
}

interface NoteEvent extends BaseEvent {
  type: 'note';
  title?: string | null;
  content: string;
}

interface BottlingEvent extends BaseEvent {
  type: 'bottling';
  bottleCount: number;
  bottleSize: number;
  unitAbbreviation: string;
  carbonationTypeId: number;
  notes?: string | null;
}

type ActivityEvent = ReadingEvent | PhReadingEvent | AdditionEvent | PhotoEvent | TastingNoteEvent | NoteEvent | BottlingEvent;

interface ActivityEventProps {
  event: ActivityEvent;
}

export function ActivityEvent({ event }: ActivityEventProps) {
  const renderEventContent = () => {
    switch (event.type) {
      case 'reading':
        return (
          <Typography variant="body2">
            Specific Gravity Reading: {event.specificGravity}
            {event.isFinal && ' (Final)'}
            {event.notes && ` - ${event.notes}`}
          </Typography>
        );
      
      case 'ph-reading':
        return (
          <Typography variant="body2">
            pH Reading: {event.phValue}
            {event.notes && ` - ${event.notes}`}
          </Typography>
        );
      
      case 'addition':
        return (
          <Typography variant="body2">
            Added {event.amount} {event.unitName} {event.ingredientName}
            {event.note && ` - ${event.note}`}
          </Typography>
        );
      
      case 'photo':
        return (
          <Box>
            <Typography variant="body2" sx={{ mb: 1 }}>
              {event.caption && `${event.caption}`}
            </Typography>
            <Box
              component="img"
              src={getResizedUrl(event.url, 1080)}
              alt={event.caption || 'Batch photo'}
              sx={{
                width: '100%',
                maxWidth: 400,
                borderRadius: 1,
                boxShadow: 1
              }}
            />
          </Box>
        );
      
      case 'tasting-note':
        return (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <Rating value={event.rating} readOnly size="small" />
            </Box>
            {event.notes && (
              <Typography variant="body2" color="text.secondary">
                {event.notes}
              </Typography>
            )}
          </Box>
        );
      
      case 'note':
        return (
          <Box>
            {event.title && (
              <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>
                {event.title}
              </Typography>
            )}
            <Typography variant="body2" color="text.secondary">
              {event.content}
            </Typography>
          </Box>
        );
      
      case 'bottling':
        return (
          <Typography variant="body2">
            Bottled {event.bottleCount} bottles of {event.bottleSize} {event.unitAbbreviation} each
            {event.notes && ` - ${event.notes}`}
          </Typography>
        );
      
      default:
        return null;
    }
  };

  return (
    <Box sx={{ mb: 3 }}>
      {event.type === 'addition' ? (
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <EventIcon type={event.type} />
          <Typography variant="body2" sx={{ ml: 1 }}>
            {event.amount} {event.unitName} {event.ingredientName}
            {event.note && ` - ${event.note}`}
          </Typography>
        </Box>
      ) : event.type === 'reading' ? (
        <Box sx={{ mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <EventIcon type={event.type} />
            <Typography variant="body2" sx={{ ml: 1 }}>
              Specific Gravity Reading: {event.specificGravity}
              {event.isFinal && ' (Final)'}
            </Typography>
          </Box>
          {event.notes && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {event.notes}
            </Typography>
          )}
        </Box>
      ) : event.type === 'ph-reading' ? (
        <Box sx={{ mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <EventIcon type={event.type} />
            <Typography variant="body2" sx={{ ml: 1 }}>
              pH Reading: {event.phValue}
            </Typography>
          </Box>
          {event.notes && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {event.notes}
            </Typography>
          )}
        </Box>
      ) : event.type === 'bottling' ? (
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <EventIcon type={event.type} />
          <Typography variant="body2" sx={{ ml: 1 }}>
            Bottled {event.bottleCount} bottles of {event.bottleSize} {event.unitAbbreviation} each
            {event.notes && ` - ${event.notes}`}
          </Typography>
        </Box>
      ) : event.type !== 'photo' ? (
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <EventIcon type={event.type} />
          {event.type === 'tasting-note' && (
            <Typography variant="body2" sx={{ ml: 1 }}>
              Tasting Note
            </Typography>
          )}
          {event.type === 'note' && (
            <Typography variant="body2" sx={{ ml: 1 }}>
              Note
            </Typography>
          )}
        </Box>
      ) : null}
      {event.type !== 'addition' && event.type !== 'reading' && event.type !== 'ph-reading' && event.type !== 'bottling' && renderEventContent()}
    </Box>
  );
} 