import { useMemo } from 'react';
import type { MeadBatch } from '../../../../api/batches';
import { buildBottlingChecklist } from '../../../../utils/bottlingChecklist';
import { useBottlings } from '../JournalTimeline/useBatchJournalData/useBottlings';
import { useIngredients } from '../JournalTimeline/useBatchJournalData/useIngredients';
import { useReadings } from '../JournalTimeline/useBatchJournalData/useReadings';
import { useStepFeeds } from '../JournalTimeline/useBatchJournalData/useStepFeeds';
import { BottlingChecklistCard } from './BottlingChecklistCard';

interface BottlingChecklistProps {
  batch: Pick<MeadBatch, 'id' | 'fermentationCompleted' | 'fermentationCompletedAt'>;
}

// Shown until the first bottling is logged. Shares query keys with the journal
// timeline, so it adds no requests of its own.
export function BottlingChecklist({ batch }: BottlingChecklistProps) {
  const { data: readings } = useReadings({ batchId: batch.id });
  const { data: additions } = useIngredients({ batchId: batch.id });
  const { data: stepFeeds } = useStepFeeds({ batchId: batch.id });
  const { data: bottlings } = useBottlings(batch.id);

  const items = useMemo(
    () =>
      buildBottlingChecklist({
        // The API keeps the date when the flag is unchecked, so only trust it
        // while the batch is marked complete.
        fermentationCompletedAt: batch.fermentationCompleted ? batch.fermentationCompletedAt : null,
        readings: readings ?? [],
        additions: additions ?? [],
        stepFeeds: stepFeeds ?? [],
      }),
    [batch.fermentationCompleted, batch.fermentationCompletedAt, readings, additions, stepFeeds],
  );

  // Partial data would understate what's been logged, so wait for all of it
  // (and stay hidden if any of it fails to load).
  if (!readings || !additions || !stepFeeds || !bottlings) return null;
  if (bottlings.length > 0) return null;

  return <BottlingChecklistCard key={batch.id} items={items} defaultExpanded={batch.fermentationCompleted} />;
}
