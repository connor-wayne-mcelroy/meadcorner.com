import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  attachHydrometer,
  calibrateAttachment,
  detachHydrometer,
  getBatchHydrometerJournal,
  getBatchHydrometerReadings,
  previewBackfill,
} from '../../../../api/hydrometers';
import { hydrometersKey, useUid } from '../../../hydrometers/useHydrometers';

// Prefix shared by every batch's readings, so a move (which ends one batch's
// attachment and starts another's) can refresh both.
const batchReadingsPrefix = (uid: string | undefined) => ['batch-hydrometer-readings', uid] as const;
export const batchReadingsKey = (uid: string | undefined, batchId: number) =>
  [...batchReadingsPrefix(uid), batchId] as const;

export function useBatchHydrometerReadings(batchId: number) {
  const uid = useUid();
  return useQuery({
    queryKey: batchReadingsKey(uid, batchId),
    queryFn: () => getBatchHydrometerReadings(batchId),
    enabled: uid !== undefined,
    staleTime: 0,
    refetchOnWindowFocus: true,
    // Readings arrive by webhook; nothing on the client knows when.
    refetchInterval: 5 * 60_000,
  });
}

// Keyed under the readings prefix, so every attach/detach/calibrate mutation
// that refreshes a batch's readings refreshes its Journal history too. No
// polling: attachments change only when the user acts.
export function useBatchHydrometerJournal(batchId: number) {
  const uid = useUid();
  return useQuery({
    queryKey: [...batchReadingsKey(uid, batchId), 'journal'],
    queryFn: () => getBatchHydrometerJournal(batchId),
    enabled: uid !== undefined,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}

export function useBackfillPreview(hydrometerId: number | null, backfillFrom: string | null) {
  const uid = useUid();
  return useQuery({
    queryKey: ['hydrometer-backfill-preview', uid, hydrometerId, backfillFrom],
    queryFn: () => previewBackfill(hydrometerId!, backfillFrom!),
    enabled: uid !== undefined && hydrometerId !== null && backfillFrom !== null,
    retry: false,
    staleTime: 0,
  });
}

function useAttachmentMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<void>) {
  const queryClient = useQueryClient();
  const uid = useUid();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: batchReadingsPrefix(uid) }),
        queryClient.invalidateQueries({ queryKey: hydrometersKey(uid) }),
      ]);
    },
  });
}

export function useAttachHydrometer() {
  return useAttachmentMutation(
    ({ hydrometerId, batchId, backfillFrom }: { hydrometerId: number; batchId: number; backfillFrom?: string }) =>
      attachHydrometer(hydrometerId, batchId, backfillFrom),
  );
}

export function useDetachHydrometer() {
  return useAttachmentMutation(({ hydrometerId, attachmentId }: { hydrometerId: number; attachmentId: number }) =>
    detachHydrometer(hydrometerId, attachmentId),
  );
}

export function useCalibrateAttachment() {
  return useAttachmentMutation(
    ({ attachmentId, referenceGravity, at }: { attachmentId: number; referenceGravity: number; at: string }) =>
      calibrateAttachment(attachmentId, referenceGravity, at),
  );
}
