import { useReadings } from './useReadings';
import { usePhReadings } from './usePhReadings';
import { useTemperatureReadings } from './useTemperatureReadings';
import { useIngredients } from './useIngredients';
import { useTastingNotes } from './useTastingNotes';
import { useNotes } from './useNotes';
import { useBottlings } from './useBottlings';
import { usePhotos } from './usePhotos';
import { useStepFeeds } from './useStepFeeds';
import { useBatchHydrometerJournal } from '../../../Insights/hydrometer/useBatchHydrometers';
import { hydrometerJournalEntries } from '../hydrometerJournalEntries';

export function useBatchJournalData(batchId: number) {
  const { data: readings = [], isLoading: readingsLoading, error: readingsError } = useReadings({ batchId });
  const { data: phReadings = [], isLoading: phReadingsLoading, error: phReadingsError } = usePhReadings({ batchId });
  const { data: temperatureReadings = [], isLoading: temperatureReadingsLoading, error: temperatureReadingsError } = useTemperatureReadings({ batchId });
  const { data: ingredients = [], isLoading: ingredientsLoading, error: ingredientsError } = useIngredients({ batchId });
  const { data: tastingNotes = [], isLoading: tastingNotesLoading, error: tastingNotesError } = useTastingNotes({ batchId });
  const { data: notes = [], isLoading: notesLoading, error: notesError } = useNotes({ batchId });
  const { data: photos = [], isLoading: photosLoading, error: photosError } = usePhotos({ batchId });
  const { data: bottlings = [], isLoading: bottlingsLoading, error: bottlingsError } = useBottlings(batchId);
  const { data: stepFeeds = [], isLoading: stepFeedsLoading, error: stepFeedsError } = useStepFeeds({ batchId });
  // Optional: the rest of the journal neither waits for it nor fails with it,
  // and its entries appear when it arrives.
  const { data: hydrometerData } = useBatchHydrometerJournal(batchId);
  const hydrometerEntries = hydrometerJournalEntries(hydrometerData?.attachments ?? []);

  const loading =
    readingsLoading ||
    phReadingsLoading ||
    temperatureReadingsLoading ||
    ingredientsLoading ||
    tastingNotesLoading ||
    notesLoading ||
    photosLoading ||
    bottlingsLoading ||
    stepFeedsLoading;

  const errors = {
    readings: readingsError,
    phReadings: phReadingsError,
    temperatureReadings: temperatureReadingsError,
    ingredients: ingredientsError,
    tastingNotes: tastingNotesError,
    notes: notesError,
    photos: photosError,
    bottlings: bottlingsError,
    stepFeeds: stepFeedsError,
  };

  return {
    readings,
    phReadings,
    temperatureReadings,
    ingredients,
    tastingNotes,
    notes,
    photos,
    bottlings,
    stepFeeds,
    hydrometerEntries,
    loading,
    errors,
  } as const;
}
