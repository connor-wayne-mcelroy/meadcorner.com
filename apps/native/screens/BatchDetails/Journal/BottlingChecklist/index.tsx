import { useBatch } from '@/hooks/useBatch';
import { useReadings } from '@/screens/BatchDetails/hooks/useReadings';
import { useBottlings } from '@/screens/BatchDetails/Journal/JournalTimeline/useTimelineData/useBottlings';
import { useNutrientAdditionsQuery } from '@/screens/BatchDetails/Journal/JournalTimeline/useTimelineData/useNutrientAdditionsQuery';
import { useStepFeedsQuery } from '@/screens/BatchDetails/Journal/JournalTimeline/useTimelineData/useStepFeedsQuery';
import { buildBottlingChecklist } from '@/utils/bottlingChecklist';
import React, { useMemo } from 'react';
import { BottlingChecklistCard } from './BottlingChecklistCard';

interface Props {
  batchId: number;
}

// Shown until the first bottling is logged. Shares query keys with the journal
// timeline, so it adds no requests of its own.
export function BottlingChecklist({ batchId }: Props) {
  const { data: batch } = useBatch(batchId);
  const { data: readings } = useReadings(batchId);
  const { data: additions } = useNutrientAdditionsQuery(batchId);
  const { data: stepFeeds } = useStepFeedsQuery(batchId);
  const { data: bottlings } = useBottlings(batchId);

  const items = useMemo(
    () =>
      buildBottlingChecklist({
        // The API keeps the date when the flag is unchecked, so only trust it
        // while the batch is marked complete.
        fermentationCompletedAt: batch?.fermentationCompleted ? batch.fermentationCompletedAt : null,
        readings: readings ?? [],
        additions: additions ?? [],
        stepFeeds: stepFeeds ?? [],
      }),
    [batch?.fermentationCompleted, batch?.fermentationCompletedAt, readings, additions, stepFeeds],
  );

  // Partial data would understate what's been logged, so wait for all of it
  // (and stay hidden if any of it fails to load).
  if (!batch || !readings || !additions || !stepFeeds || !bottlings) return null;
  if (bottlings.length > 0) return null;

  return <BottlingChecklistCard key={batchId} items={items} defaultExpanded={batch.fermentationCompleted} />;
}
