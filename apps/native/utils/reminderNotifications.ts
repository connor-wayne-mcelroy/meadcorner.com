import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { auth } from '@/firebaseConfig';
import { ensureLocalNotificationPermission } from '@/utils/notifications';

// Local notifications for batch reminders, keyed by reminder id so an edit
// replaces the pending one and done/delete cancels it. Saves made on this
// device schedule straight away; each time a batch's reminder list loads, the
// batch's notifications are reconciled against it, which picks up changes
// made elsewhere. Server-sent push is a later step.

export interface ReminderNotificationInput {
  id: number;
  batchId: number;
  message: string;
  remindDate: string;
  isComplete: boolean;
}

const ID_PREFIX = 'reminder-';
export const reminderNotificationId = (reminderId: number) => `${ID_PREFIX}${reminderId}`;

// What a reminder notification carries in content.data. uid is the account
// that scheduled it, so sign-out can clear that account's reminders;
// remindDate and batchName let a refreshed list be compared and rescheduled.
interface ReminderNotificationData {
  reminderId?: number;
  batchId?: number;
  uid?: string | null;
  remindDate?: string;
  batchName?: string | null;
}

// Operations on one reminder's notification run one at a time, in the order
// they were asked for. Otherwise a schedule still waiting on the permission
// check could land after a later "done" or delete had cancelled it, and the
// alert would fire anyway. The last change saved wins.
const queues = new Map<number, Promise<void>>();

// Batches deleted on this device. A save that was still in flight when its
// batch was deleted must not schedule anything afterwards: the reminder went
// with the batch. Batch ids aren't reused.
const deletedBatchIds = new Set<number>();

// Bumped by every change to a batch's notifications. A reconciliation works
// from the list it was given and stops once anything newer touches the batch
// (a save on this device, or a later reconciliation), so its stale snapshot
// can't undo that change.
const batchGenerations = new Map<number, number>();
function supersede(batchId: number): number {
  const generation = (batchGenerations.get(batchId) ?? 0) + 1;
  batchGenerations.set(batchId, generation);
  return generation;
}

function inOrder<T>(reminderId: number, op: () => Promise<T>): Promise<T> {
  const previous = queues.get(reminderId) ?? Promise.resolve();
  const result = previous.then(op);
  const settled = result.then(() => undefined, () => undefined);
  queues.set(reminderId, settled);
  void settled.then(() => {
    if (queues.get(reminderId) === settled) queues.delete(reminderId);
  });
  return result;
}

async function cancelNow(reminderId: number): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(reminderNotificationId(reminderId));
  } catch (e) {
    console.warn('Failed to cancel reminder notification', e);
  }
}

/** After a reminder is deleted on this device. */
export async function cancelReminderNotification(reminderId: number, batchId: number): Promise<void> {
  if (Platform.OS === 'web') return;
  supersede(batchId);
  return inOrder(reminderId, () => cancelNow(reminderId));
}

export const currentUid = (): string | null => auth.currentUser?.uid ?? null;

/**
 * Schedules (or replaces) the notification for a reminder. Done reminders and
 * ones already due get none. Returns whether one is now scheduled. Never
 * throws: the reminder itself is saved either way.
 *
 * `uid` is the account that saved the reminder; capture it before the save.
 * If a different account (or none) is signed in by the time the notification
 * is scheduled, it's cancelled again, so a save that finishes after sign-out
 * can't leave the previous account's text on the device.
 */
export async function syncReminderNotification(
  reminder: ReminderNotificationInput,
  batchName?: string,
  options: { askPermission?: boolean; uid?: string | null } = {},
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  supersede(reminder.batchId);
  return scheduleOrCancel(reminder, batchName, options);
}

function scheduleOrCancel(
  reminder: ReminderNotificationInput,
  batchName?: string,
  { askPermission = true, uid = currentUid() }: { askPermission?: boolean; uid?: string | null } = {},
): Promise<boolean> {
  return inOrder(reminder.id, async () => {
    const due = new Date(reminder.remindDate);
    if (reminder.isComplete || !(due.getTime() > Date.now())) {
      await cancelNow(reminder.id);
      return false;
    }
    if (uid === null || currentUid() !== uid || deletedBatchIds.has(reminder.batchId)) return false;
    try {
      const granted = askPermission
        ? await ensureLocalNotificationPermission()
        : (await Notifications.getPermissionsAsync()).granted;
      if (!granted) return false;
      await Notifications.scheduleNotificationAsync({
        identifier: reminderNotificationId(reminder.id),
        content: {
          title: batchName ? `Reminder: ${batchName}` : 'Batch reminder',
          body: reminder.message,
          data: {
            reminderId: reminder.id,
            batchId: reminder.batchId,
            uid,
            remindDate: reminder.remindDate,
            batchName: batchName ?? null,
          } satisfies ReminderNotificationData,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: due,
          channelId: 'default',
        },
      });
      // The account changed or the batch was deleted while this was
      // pending. That cleanup may already have run, so undo it here.
      if (currentUid() !== uid || deletedBatchIds.has(reminder.batchId)) {
        await cancelNow(reminder.id);
        return false;
      }
      return true;
    } catch (e) {
      console.warn('Failed to schedule reminder notification', e);
      return false;
    }
  });
}

async function scheduledReminderNotifications() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled
    .filter((n) => n.identifier.startsWith(ID_PREFIX))
    .map((n) => ({ identifier: n.identifier, body: n.content.body, data: (n.content.data ?? {}) as ReminderNotificationData }));
}

// Reconciliations run one at a time, each after the notification work
// already queued, so each sees the alerts the previous ones scheduled.
let reconciling: Promise<void> = Promise.resolve();

/**
 * Makes this device's notifications for a batch match its reminder list as
 * just loaded from the server: every open, future reminder has one with its
 * current text and time; done, past and deleted ones have none. Idempotent,
 * so it repairs anything missed earlier (a failed schedule, a change made on
 * another device). Never asks for permission and never throws.
 *
 * `uid` is the account the list belongs to, by default the one signed in
 * when this is called. The pass runs later, after those queued before it;
 * if another account (or none) is signed in by then, it does nothing, so
 * one account's reminders are never scheduled under another.
 */
export function reconcileBatchReminderNotifications(
  batchId: number,
  reminders: ReminderNotificationInput[],
  batchName?: string,
  { uid = currentUid() }: { uid?: string | null } = {},
): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  const generation = supersede(batchId);
  const run = reconciling.then(() => reconcileNow(batchId, reminders, batchName, generation, uid));
  reconciling = run;
  return run;
}

async function reconcileNow(
  batchId: number,
  reminders: ReminderNotificationInput[],
  batchName: string | undefined,
  generation: number,
  uid: string | null,
): Promise<void> {
  const superseded = () => batchGenerations.get(batchId) !== generation;
  try {
    if (uid === null || currentUid() !== uid || superseded()) return;
    await Promise.all(queues.values());
    // Another account's notifications are left to sign-out cleanup.
    const pending = (await scheduledReminderNotifications())
      .filter((n) => n.data.batchId === batchId && n.data.uid === uid);
    for (const n of pending) {
      const id = n.data.reminderId;
      if (superseded() || currentUid() !== uid) return;
      if (id !== undefined && !reminders.some((r) => r.id === id)) await inOrder(id, () => cancelNow(id));
    }
    for (const reminder of reminders) {
      if (superseded() || currentUid() !== uid) return;
      const n = pending.find((p) => p.data.reminderId === reminder.id);
      const name = batchName ?? n?.data.batchName ?? undefined;
      const wanted = !reminder.isComplete && new Date(reminder.remindDate).getTime() > Date.now();
      const current = n !== undefined
        && n.body === reminder.message
        && new Date(reminder.remindDate).getTime() === new Date(n.data.remindDate ?? NaN).getTime()
        && (n.data.batchName ?? undefined) === name;
      if (wanted ? !current : n !== undefined) {
        // Schedules, reschedules or cancels as the reminder needs.
        await scheduleOrCancel(reminder, name, { askPermission: false, uid });
      }
    }
  } catch (e) {
    console.warn('Failed to reconcile reminder notifications', e);
  }
}

// Cancels this device's pending reminder notifications that match, and
// dismisses matching ones already shown. Never throws: it runs after the
// change it follows has already been saved.
async function cancelReminderNotificationsWhere(
  match: (data: ReminderNotificationData) => boolean,
): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    // Let in-flight schedules land first, so none appears after this pass.
    await Promise.all(queues.values());
    const ids = (await scheduledReminderNotifications())
      .filter((n) => match(n.data))
      .map((n) => n.identifier);
    await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
    const shown = (await Notifications.getPresentedNotificationsAsync())
      .filter((n) => n.request.identifier.startsWith(ID_PREFIX)
        && match((n.request.content.data ?? {}) as ReminderNotificationData))
      .map((n) => n.request.identifier);
    await Promise.all(shown.map((id) => Notifications.dismissNotificationAsync(id)));
  } catch (e) {
    console.warn('Failed to cancel reminder notifications', e);
  }
}

/** After a batch is deleted, here or elsewhere: its reminders went with it. */
export function cancelBatchReminderNotifications(batchId: number): Promise<void> {
  deletedBatchIds.add(batchId);
  return cancelReminderNotificationsWhere((data) => data.batchId === batchId);
}

// How often a batch's list is fetched again when each fetch overlaps a
// change made on this device, before that batch is left for next time.
const MAX_FETCH_ATTEMPTS = 3;

/**
 * Reconciles every batch this device has pending alerts for, e.g. when the
 * app comes back to the foreground, so changes made elsewhere apply without
 * opening each batch. `fetchReminders` returns a batch's reminders, null if
 * the batch is gone (its alerts are cancelled), and throws when it can't
 * tell (offline, server error); those batches are left alone. Never throws.
 *
 * A list whose fetch overlapped a change to the batch's notifications (a
 * save on this device, say) may predate it, so it's fetched again rather
 * than reconciled: a reminder read as open before it was marked done here
 * would otherwise get its alert back.
 */
export async function reconcileAllReminderNotifications(
  fetchReminders: (batchId: number) => Promise<ReminderNotificationInput[] | null>,
): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const uid = currentUid();
    if (uid === null) return;
    const batchIds = new Set<number>();
    for (const n of await scheduledReminderNotifications()) {
      if (n.data.uid === uid && typeof n.data.batchId === 'number') batchIds.add(n.data.batchId);
    }
    for (const batchId of batchIds) {
      for (let attempt = 1; attempt <= MAX_FETCH_ATTEMPTS; attempt++) {
        const generation = batchGenerations.get(batchId);
        let reminders: ReminderNotificationInput[] | null;
        try {
          reminders = await fetchReminders(batchId);
        } catch {
          break;
        }
        if (currentUid() !== uid) return;
        // Gone is gone, however old the answer: batch ids aren't reused.
        if (reminders === null) {
          await cancelBatchReminderNotifications(batchId);
          break;
        }
        if (batchGenerations.get(batchId) === generation) {
          await reconcileBatchReminderNotifications(batchId, reminders, undefined, { uid });
          break;
        }
      }
    }
  } catch (e) {
    console.warn('Failed to reconcile reminder notifications', e);
  }
}

/**
 * On sign-out (uid null) cancels every reminder notification, since they show
 * batch names and the user's own text. Signed in, cancels those any other
 * account scheduled.
 */
export function cancelOtherAccountsReminderNotifications(uid: string | null): Promise<void> {
  return cancelReminderNotificationsWhere((data) => uid === null || data.uid !== uid);
}
