import { Science, Add, PhotoCamera, RateReview, Liquor, Scale, Note } from '@mui/icons-material';

type EventType = 'reading' | 'ph-reading' | 'addition' | 'photo' | 'tasting-note' | 'note' | 'bottling';

interface EventIconProps {
  type: EventType;
}

export function EventIcon({ type }: EventIconProps) {
  switch (type) {
    case 'reading':
      return <Scale color="primary" sx={{ mr: 1 }} />;
    case 'ph-reading':
      return <Science color="info" sx={{ mr: 1 }} />;
    case 'addition':
      return <Add color="success" sx={{ mr: 1 }} />;
    case 'photo':
      return <PhotoCamera color="warning" sx={{ mr: 1 }} />;
    case 'tasting-note':
      return <RateReview color="warning" sx={{ mr: 1 }} />;
    case 'note':
      return <Note color="info" sx={{ mr: 1 }} />;
    case 'bottling':
      return <Liquor color="secondary" sx={{ mr: 1 }} />;
    default:
      return null;
  }
} 