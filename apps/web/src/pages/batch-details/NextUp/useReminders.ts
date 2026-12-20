import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createReminder,
  deleteReminder,
  getReminders,
  updateReminder,
} from '../../../api/reminders';
import type { CreateReminder, UpdateReminder } from '../../../schemas/reminders';

export const remindersQueryKey = (batchId: number) => ['reminders', batchId];

/**
 * Refetches a batch's list after a save. A fetch already in flight is
 * cancelled first: it may have been sent before the save, and with no list
 * cached yet, invalidating alone would reuse it rather than fetch again, so
 * its pre-save answer would be shown.
 */
export async function refreshReminders(queryClient: QueryClient, batchId: number): Promise<void> {
  const queryKey = remindersQueryKey(batchId);
  await queryClient.cancelQueries({ queryKey });
  await queryClient.invalidateQueries({ queryKey });
}

export function useReminders(batchId: number) {
  return useQuery({
    queryKey: remindersQueryKey(batchId),
    queryFn: () => getReminders(batchId),
    enabled: !!batchId,
    // The app default is never stale. Reminders also change on the phone, so
    // refetch whenever the list mounts again or the tab regains focus.
    staleTime: 0,
  });
}

export function useCreateReminder(batchId: number, onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateReminder) => createReminder(batchId, data),
    onSuccess: () => {
      void refreshReminders(queryClient, batchId);
      onSuccess?.();
    },
  });
}

export function useUpdateReminder(batchId: number, onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateReminder }) => updateReminder(batchId, id, data),
    onSuccess: () => {
      void refreshReminders(queryClient, batchId);
      onSuccess?.();
    },
  });
}

export function useDeleteReminder(batchId: number, onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteReminder(batchId, id),
    onSuccess: () => {
      void refreshReminders(queryClient, batchId);
      onSuccess?.();
    },
  });
}
