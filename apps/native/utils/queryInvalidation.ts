import { queryClient } from '@/api/client';
import { refreshInsights } from './insightQueries';

function invalidate(key: string, batchId?: number) {
  void queryClient.invalidateQueries({
    queryKey: batchId === undefined ? [key] : [key, batchId],
    exact: true,
  });
}

function invalidateGravity(key: 'readings' | 'stepFeeds', batchId: number) {
  invalidate(key, batchId);
  invalidate('fermentationStats', batchId);
  invalidate('batches', batchId);
  invalidate('batches');
  invalidate('public-batch', batchId);
  void refreshInsights(queryClient, 'overview', 'fermentation');
}
export const invalidateReadingQueries = (id: number) => invalidateGravity('readings', id);
export const invalidateStepFeedQueries = (id: number) => invalidateGravity('stepFeeds', id);
export const invalidatePhReadingQueries = (id: number) =>
  invalidateJournalEntryQueries('ph-readings', id);
export const invalidateTemperatureReadingQueries = (id: number) =>
  invalidateJournalEntryQueries('temperature-readings', id);

type JournalKey =
  | 'notes'
  | 'tastingNotes'
  | 'batchPhotos'
  | 'bottlings'
  | 'nutrientAdditions'
  | 'ph-readings'
  | 'temperature-readings';
export function invalidateJournalEntryQueries(key: JournalKey, batchId: number) {
  invalidate(key, batchId);
  invalidate('public-batch', batchId);
  switch (key) {
    case 'batchPhotos':
      invalidate('batches');
      invalidate('batches', batchId);
      invalidate('community-batches');
      void refreshInsights(queryClient, 'photos');
      break;
    case 'bottlings':
      void refreshInsights(queryClient, 'overview');
      break;
    case 'tastingNotes':
      void refreshInsights(queryClient, 'overview', 'tasting');
  }
}
