import type { JournalItem } from '@/components/Journal/types';
import { BottlingEntry } from './BottlingEntry';
import { HydrometerEntry } from './HydrometerEntry';
import { NoteEntry } from './NoteEntry';
import { NutrientEntry } from './NutrientEntry';
import { PhotoEntry } from './PhotoEntry';
import { PhReadingEntry } from './PhReadingEntry';
import { ReadingEntry } from './ReadingEntry';
import { StepFeedEntry } from './StepFeedEntry';
import { TastingEntry } from './TastingEntry';
import { TemperatureReadingEntry } from './TemperatureReadingEntry';

interface JournalEntryProps {
  item: JournalItem;
  isLast?: boolean;
  onEdit: (entry: JournalItem) => void;
}

export function JournalEntry({ item, isLast = false, onEdit }: JournalEntryProps) {
  const onPress = () => onEdit(item);
  switch (item.type) {
    case 'nutrient':
      return <NutrientEntry item={item} isLast={isLast} onPress={onPress} />;
    case 'tasting':
      return <TastingEntry item={item} isLast={isLast} onPress={onPress} />;
    case 'note':
      return <NoteEntry item={item} isLast={isLast} onPress={onPress} />;
    case 'reading':
      return <ReadingEntry item={item} isLast={isLast} onPress={onPress} />;
    case 'ph-reading':
      return <PhReadingEntry item={item} isLast={isLast} onPress={onPress} />;
    case 'temperature-reading':
      return <TemperatureReadingEntry item={item} isLast={isLast} onPress={onPress} />;
    case 'bottling':
      return <BottlingEntry item={item} isLast={isLast} onPress={onPress} />;
    case 'photo':
      return <PhotoEntry item={item} isLast={isLast} onPress={onPress} />;
    case 'step-feed':
      return <StepFeedEntry item={item} isLast={isLast} onPress={onPress} />;
    case 'hydrometer':
      return <HydrometerEntry item={item} isLast={isLast} />;
    default:
      return null;
  }
}
