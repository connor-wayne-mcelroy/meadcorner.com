import type { JournalItem } from '@/components/Journal/types';
import { BottlingEntry } from '@/components/Journal/Entry/BottlingEntry';
import { NoteEntry } from '@/components/Journal/Entry/NoteEntry';
import { NutrientEntry } from '@/components/Journal/Entry/NutrientEntry';
import { PhotoEntry } from '@/components/Journal/Entry/PhotoEntry';
import { PhReadingEntry } from '@/components/Journal/Entry/PhReadingEntry';
import { ReadingEntry } from '@/components/Journal/Entry/ReadingEntry';
import { TastingEntry } from '@/components/Journal/Entry/TastingEntry';

interface PublicJournalEntryProps {
  item: JournalItem;
  isLast?: boolean;
}

export function PublicJournalEntry({
  item,
  isLast = false,
}: PublicJournalEntryProps) {
  // Read-only version - no onPress handlers
  const getEntryComponent = () => {
    switch (item.type) {
      case 'nutrient':
        return (
          <NutrientEntry
            item={item}
            isLast={isLast}
            onPress={() => { }} // No-op for public view
          />
        );
      case 'tasting':
        return (
          <TastingEntry
            item={item}
            isLast={isLast}
            onPress={() => { }} // No-op for public view
          />
        );
      case 'note':
        return (
          <NoteEntry
            item={item}
            isLast={isLast}
            onPress={() => { }} // No-op for public view
          />
        );
      case 'reading':
        return (
          <ReadingEntry
            item={item}
            isLast={isLast}
            onPress={() => { }} // No-op for public view
          />
        );
      case 'ph-reading':
        return (
          <PhReadingEntry
            item={item}
            isLast={isLast}
            onPress={() => { }} // No-op for public view
          />
        );
      case 'bottling':
        return (
          <BottlingEntry
            item={item}
            isLast={isLast}
            onPress={() => { }} // No-op for public view
          />
        );
      case 'photo':
        return (
          <PhotoEntry
            item={item}
            isLast={isLast}
            onPress={() => { }} // No-op for public view
          />
        );
      default:
        return null;
    }
  };

  return getEntryComponent();
}

