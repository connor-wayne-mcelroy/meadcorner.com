import { usePublicBatch } from '@/hooks/usePublicBatch';
import { combineTimelineData } from '@/utils/timelineUtils';
import { usePublicBatchId } from '../hooks/usePublicBatchId';

export function usePublicTimelineData() {
  const publicBatchId = usePublicBatchId();
  const { data: publicBatch } = usePublicBatch(publicBatchId);

  if (!publicBatch) {
    return { timelineData: [] };
  }

  // Public payload uses different date field names than the private endpoints
  // (readingDate / addedAt). Normalize to a common `date` field so the
  // existing JournalItem-based timeline utilities work as-is.
  const timelineData = combineTimelineData([
    { entries: publicBatch.additions.map(a => ({ ...a, date: a.addedAt })), type: 'nutrient' },
    { entries: publicBatch.tastingNotes, type: 'tasting' },
    { entries: publicBatch.notes, type: 'note' },
    { entries: publicBatch.readings.map(r => ({ ...r, date: r.readingDate })), type: 'reading' },
    { entries: publicBatch.phReadings.map(r => ({ ...r, date: r.readingDate })), type: 'ph-reading' },
    { entries: publicBatch.bottlings, type: 'bottling' },
    { entries: publicBatch.photos, type: 'photo' },
  ]);

  return { timelineData };
}

