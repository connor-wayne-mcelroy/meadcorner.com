import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  archiveHydrometer,
  getHydrometers,
  getHydrometerSetup,
  renameHydrometer,
  restoreHydrometer,
  rotateIngestToken,
  type Hydrometer,
} from '../../api/hydrometers';
import { useAuth } from '../../hooks/useAuth';

// Keyed by the signed-in user: the app keeps one QueryClient across sign-out
// and sign-in, and the setup response holds a private ingest URL that must
// never be shown to the next person who signs in on the same tab.
export const hydrometersKey = (uid: string | undefined) => ['hydrometers', uid] as const;
export const hydrometerSetupKey = (uid: string | undefined) => ['hydrometer-setup', uid] as const;

export function useUid(): string | undefined {
  return useAuth().currentUser?.uid;
}

// Readings arrive by webhook, so nothing on the client knows when to
// refetch. Poll: quickly while waiting for a first reading (setup), slowly
// once devices are reporting.
function pollInterval(devices: Hydrometer[] | undefined): number {
  const active = devices?.filter((d) => !d.archivedAt) ?? [];
  const waiting = active.length === 0 || active.some((d) => d.status === 'waiting');
  return waiting ? 15_000 : 60_000;
}

export function useHydrometers() {
  const uid = useUid();
  return useQuery({
    queryKey: hydrometersKey(uid),
    queryFn: getHydrometers,
    enabled: uid !== undefined,
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: (query) => pollInterval(query.state.data),
  });
}

export function useHydrometerSetup() {
  const uid = useUid();
  return useQuery({
    queryKey: hydrometerSetupKey(uid),
    queryFn: getHydrometerSetup,
    enabled: uid !== undefined,
    staleTime: 0,
    refetchOnWindowFocus: true,
    // Token-level rejections (e.g. a payload with no device name) show up here.
    refetchInterval: 60_000,
  });
}

export function useRotateIngestToken() {
  const queryClient = useQueryClient();
  const uid = useUid();
  return useMutation({
    mutationFn: rotateIngestToken,
    onSuccess: (setup) => {
      queryClient.setQueryData(hydrometerSetupKey(uid), setup);
    },
  });
}

function useHydrometerMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<void>) {
  const queryClient = useQueryClient();
  const uid = useUid();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: hydrometersKey(uid) }),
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
