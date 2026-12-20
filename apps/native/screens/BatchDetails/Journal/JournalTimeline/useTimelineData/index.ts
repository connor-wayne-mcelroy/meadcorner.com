import { useReadings } from '@/screens/BatchDetails/hooks/useReadings';
import { useBatchHydrometerJournal } from '@/hooks/hydrometers/useHydrometers';
import { hydrometerJournalEntries } from '@/utils/hydrometerJournal';
import { combineTimelineData } from '@/utils/timelineUtils';
import { useBottlings } from './useBottlings';
import { useNotes } from './useNotes';
import { useNutrientAdditionsQuery } from './useNutrientAdditionsQuery';
import { usePhotos } from './usePhotos';
import { usePhReadings } from './usePhReadings';
import { useStepFeedsQuery } from './useStepFeedsQuery';
import { useTemperatureReadings } from './useTemperatureReadings';
import { useTastingNotes } from './useTastingNotes';

export function useTimelineData(batchId: number) {
  const nutrientAdditions = useNutrientAdditionsQuery(batchId);
  const tastingNotes = useTastingNotes(batchId);
  const readings = useReadings(batchId);
  const phReadings = usePhReadings(batchId);
  const temperatureReadings = useTemperatureReadings(batchId);
  const bottlings = useBottlings(batchId);
  const photos = usePhotos(batchId);
  const notes = useNotes(batchId);
  const stepFeeds = useStepFeedsQuery(batchId);
  // Its errors are silent, and an API without the endpoint (404) just leaves
  // these entries out.
  const { data: hydrometerData } = useBatchHydrometerJournal(batchId);
  const hydrometerEntries = hydrometerJournalEntries(hydrometerData?.attachments ?? []);

  // Combine all data into a single timeline array
  const timelineData = combineTimelineData([
    { entries: nutrientAdditions.data ?? [], type: 'nutrient' },
    { entries: tastingNotes.data ?? [], type: 'tasting' },
    { entries: notes.data ?? [], type: 'note' },
    { entries: readings.data ?? [], type: 'reading' },
    { entries: phReadings.data ?? [], type: 'ph-reading' },
    { entries: temperatureReadings.data ?? [], type: 'temperature-reading' },
    { entries: bottlings.data ?? [], type: 'bottling' },
    { entries: photos.data ?? [], type: 'photo' },
    { entries: stepFeeds.data ?? [], type: 'step-feed' },
    { entries: hydrometerEntries, type: 'hydrometer' },
  ]);

  const queries = [
    nutrientAdditions,
    tastingNotes,
    readings,
    phReadings,
    temperatureReadings,
    bottlings,
    photos,
    notes,
    stepFeeds,
  ];
  return {
    timelineData,
    loading: queries.some((q) => q.isLoading),
    incomplete: queries.some((q) => q.isError && !q.data),
    retry: () => queries.filter((q) => q.isError).forEach((q) => void q.refetch()),
  };
}
