import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  archiveHydrometer,
  attachHydrometer,
  calibrateAttachment,
  detachHydrometer,
  getBatchHydrometerJournal,
  getBatchHydrometerReadings,
  getHydrometers,
  getHydrometerSetup,
  previewBackfill,
  renameHydrometer,
  restoreHydrometer,
  rotateIngestToken,
  type Hydrometer,
} from '@/api/hydrometers';
import { useAuthContext } from '@/hooks/useAuthContext';

// Every key carries the signed-in user's uid: the app keeps one QueryClient
// across sign-out/sign-in, and setup holds a private ingest URL that must
// never be shown to the next person who signs in on this device.
export const hydrometersKey = (uid: string | undefined) => ['hydrometers', uid] as const;
export const hydrometerSetupKey = (uid: string | undefined) => ['hydrometer-setup', uid] as const;
const batchReadingsPrefix = (uid: string | undefined) => ['batch-hydrometer-readings', uid] as const;
export const batchReadingsKey = (uid: string | undefined, batchId: number) => [...batchReadingsPrefix(uid), batchId] as const;

// Readings arrive by webhook, so nothing in the app knows when to refetch.
// These queries poll while mounted (the app's default staleTime is Infinity)
// and keep failures out of the global error alert.
const polled = { staleTime: 0, meta: { silentErrors: true } } as const;

export function useUid(): string | undefined {
  return useAuthContext().user?.uid;
}

function pollInterval(devices: Hydrometer[] | undefined): number {
  const active = devices?.filter((d) => !d.archivedAt) ?? [];
  const waiting = active.length === 0 || active.some((d) => d.status === 'waiting');
  return waiting ? 15_000 : 60_000;
}

export function useHydrometers({ poll = true }: { poll?: boolean } = {}) {
  const uid = useUid();
  return useQuery({
    ...polled,
    queryKey: hydrometersKey(uid),
    queryFn: getHydrometers,
    enabled: uid !== undefined,
    refetchInterval: poll ? (query) => pollInterval(query.state.data) : false,
  });
}

export function useHydrometerSetup() {
  const uid = useUid();
  return useQuery({
    ...polled,
    queryKey: hydrometerSetupKey(uid),
    queryFn: getHydrometerSetup,
    enabled: uid !== undefined,
    refetchInterval: 60_000,
  });
}

export function useBatchHydrometerReadings(batchId: number) {
  const uid = useUid();
  return useQuery({
    ...polled,
    queryKey: batchReadingsKey(uid, batchId),
    queryFn: () => getBatchHydrometerReadings(batchId),
    enabled: uid !== undefined && !!batchId,
    refetchInterval: 5 * 60_000,
  });
}

// Keyed under the readings prefix, so every hydrometer mutation (they all
// invalidate that prefix) refreshes a batch's Journal history too. No
// polling: attachments change only when the user acts. A 404 from an API
// without the endpoint stays silent and leaves the entries out.
export function useBatchHydrometerJournal(batchId: number) {
  const uid = useUid();
  const query = useQuery({
    ...polled,
    queryKey: [...batchReadingsKey(uid, batchId), 'journal'],
    queryFn: () => getBatchHydrometerJournal(batchId),
    enabled: uid !== undefined && !!batchId,
  });
  // React Query's refetch-on-focus isn't wired to screen focus on native, so
  // refresh when the Journal comes back into view (a detach or rename may
  // have happened on another client meanwhile).
  const { refetch } = query;
  const enabled = uid !== undefined && !!batchId;
  useFocusEffect(useCallback(() => {
    if (enabled) refetch({ cancelRefetch: false });
  }, [enabled, refetch]));
  return query;
}

export function useBackfillPreview(hydrometerId: number | null, backfillFrom: string | null) {
  const uid = useUid();
  return useQuery({
    queryKey: ['hydrometer-backfill-preview', uid, hydrometerId, backfillFrom],
    queryFn: () => previewBackfill(hydrometerId!, backfillFrom!),
    enabled: uid !== undefined && hydrometerId !== null && backfillFrom !== null,
    retry: false,
    staleTime: 0,
    meta: { silentErrors: true },
  });
}

export function useRotateIngestToken() {
  const queryClient = useQueryClient();
  const uid = useUid();
  return useMutation({
    mutationFn: rotateIngestToken,
    onSuccess: (setup) => queryClient.setQueryData(hydrometerSetupKey(uid), setup),
  });
}

// Any change to devices or attachments refreshes the device list and every
// batch's readings (a move ends one batch's attachment and starts another's).
function useHydrometerMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<void>) {
  const queryClient = useQueryClient();
  const uid = useUid();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: hydrometersKey(uid) }),
        queryClient.invalidateQueries({ queryKey: batchReadingsPrefix(uid) }),
      ]);
    },
  });
}

export function useRenameHydrometer() {
  return useHydrometerMutation(({ id, name }: { id: number; name: string }) => renameHydrometer(id, name));
}

export function useArchiveHydrometer() {
  return useHydrometerMutation((id: number) => archiveHydrometer(id));
}

export function useRestoreHydrometer() {
  return useHydrometerMutation((id: number) => restoreHydrometer(id));
}

export function useAttachHydrometer() {
  return useHydrometerMutation(
    ({ hydrometerId, batchId, backfillFrom }: { hydrometerId: number; batchId: number; backfillFrom?: string }) =>
      attachHydrometer(hydrometerId, batchId, backfillFrom),
  );
}

export function useDetachHydrometer() {
  return useHydrometerMutation(({ hydrometerId, attachmentId }: { hydrometerId: number; attachmentId: number }) =>
    detachHydrometer(hydrometerId, attachmentId),
  );
}

export function useCalibrateAttachment() {
  return useHydrometerMutation(
    ({ attachmentId, referenceGravity, at }: { attachmentId: number; referenceGravity: number; at: string }) =>
      calibrateAttachment(attachmentId, referenceGravity, at),
  );
}
