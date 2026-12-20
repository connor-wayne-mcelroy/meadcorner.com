import {
  createReminder,
  deleteReminder,
  getReminders,
  updateReminder,
  type Reminder,
} from '@/api/reminders';
import type { CreateReminder, UpdateReminder } from '@/schemas/reminders';
import {
  cancelReminderNotification,
  currentUid,
  reconcileBatchReminderNotifications,
  syncReminderNotification,
} from '@/utils/reminderNotifications';
import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { Alert, AppState, Platform } from 'react-native';

export const remindersQueryKey = (batchId: number) => ['reminders', batchId];

/**
 * Refetches a batch's list after a save. A fetch already in flight is
 * cancelled first: it may have been sent before the save, and with no list
 * cached yet, invalidating alone would reuse it rather than fetch again. Its
 * pre-save answer would then be shown, and reconciled, cancelling the alert
 * just scheduled for a new reminder.
 */
export async function refreshReminders(queryClient: QueryClient, batchId: number): Promise<void> {
  const queryKey = remindersQueryKey(batchId);
  await queryClient.cancelQueries({ queryKey });
  await queryClient.invalidateQueries({ queryKey });
}

export function useReminders(batchId: number, batchName?: string) {
  const query = useQuery({
    queryKey: remindersQueryKey(batchId),
    queryFn: () => getReminders(batchId),
    enabled: !!batchId,
    // The app default is never stale. Reminders also change on web, so
    // refetch whenever the list mounts again.
    staleTime: 0,
    // NextUp shows a failed load inline. Without this, a refetch on resume
    // while offline would also raise the global error alert.
    meta: { silentErrors: true },
  });

  // Reminders may change on another device while the app is in the
  // background, so refetch when it comes back.
  const { refetch } = query;
  useEffect(() => {
    if (!batchId) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refetch();
    });
    return () => subscription.remove();
  }, [batchId, refetch]);

  // Each newly fetched list brings this device's notifications for the batch
  // in line with it. Only lists fetched since this screen opened count: the
  // cached one shown meanwhile may predate reminders saved since (e.g. a
  // calculator's doses). A failed refetch leaves dataUpdatedAt as it was, so
  // the list already reconciled isn't used again.
  const reconciledAt = useRef(Date.now() - 1);
  const nameRef = useRef(batchName);
  nameRef.current = batchName;
  const { data, dataUpdatedAt, isFetching } = query;
  useEffect(() => {
    if (data && !isFetching && dataUpdatedAt > reconciledAt.current) {
      reconciledAt.current = dataUpdatedAt;
      void reconcileBatchReminderNotifications(batchId, data, nameRef.current);
    }
  }, [batchId, data, dataUpdatedAt, isFetching]);

  return query;
}

// Each mutation keeps this device's local notification in step with the
// saved reminder. Notification failures never fail the mutation, but the
// user is told when a future reminder got no notification. The account is
// captured when the save starts (onMutate), so a save that finishes after
// sign-out schedules nothing.

async function syncAndWarn(reminder: Reminder, batchName: string | undefined, uid: string | null) {
  const scheduled = await syncReminderNotification(reminder, batchName, { uid });
  const wanted = !reminder.isComplete && new Date(reminder.remindDate).getTime() > Date.now();
  if (!scheduled && wanted && Platform.OS !== 'web' && uid !== null && currentUid() === uid) {
    Alert.alert(
      'Notification Not Set',
      'The reminder is saved, but this device won\'t notify you when it\'s due. Check that notifications are allowed for Batch Journal.',
    );
  }
}

export function useCreateReminder(batchId: number, batchName?: string, onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateReminder) => createReminder(batchId, data),
    onMutate: () => ({ uid: currentUid() }),
    onSuccess: (reminder, _data, context) => {
      void refreshReminders(queryClient, batchId);
      void syncAndWarn(reminder, batchName, context?.uid ?? null);
      onSuccess?.();
    },
  });
}

export function useUpdateReminder(batchId: number, batchName?: string, onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateReminder }) => updateReminder(batchId, id, data),
    onMutate: () => ({ uid: currentUid() }),
    onSuccess: (reminder, _vars, context) => {
      void refreshReminders(queryClient, batchId);
      void syncAndWarn(reminder, batchName, context?.uid ?? null);
      onSuccess?.();
    },
  });
}

export function useDeleteReminder(batchId: number, onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await deleteReminder(batchId, id);
      return id;
    },
    onSuccess: (id) => {
      void refreshReminders(queryClient, batchId);
      void cancelReminderNotification(id, batchId);
      onSuccess?.();
    },
  });
}
