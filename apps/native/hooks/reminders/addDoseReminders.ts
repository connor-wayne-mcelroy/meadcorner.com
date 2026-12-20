import { createReminders, type Reminder } from '@/api/reminders';
import { queryClient } from '@/api/client';
import type { CreateReminder } from '@/schemas/reminders';
import { ensureLocalNotificationPermission } from '@/utils/notifications';
import { currentUid, syncReminderNotification } from '@/utils/reminderNotifications';
import { refreshReminders } from './useReminders';

export interface DoseStep {
  // Days after `now` (pitch) the dose is due.
  day: number;
  message: string;
}

export interface DoseRemindersResult {
  // False: saved, but this device won't notify for any of them.
  notificationsAllowed: boolean;
  // Future doses whose notification couldn't be scheduled despite permission.
  alertsMissed: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Saves a nutrient calculator's dosing schedule as reminders on the batch, so
 * the doses show in its "Next up" list, and schedules a local notification for
 * each future one. The reminders are saved in one request, all or none.
 *
 * To retry, pass the first attempt's `now`. The same text and times go out
 * again, and the server returns the rows it already saved for them (e.g. when
 * the first response was lost) rather than creating duplicates.
 */
export async function addDoseReminders(
  batch: { id: number; name: string },
  steps: DoseStep[],
  { now = Date.now() }: { now?: number } = {},
): Promise<DoseRemindersResult> {
  if (steps.length === 0) return { notificationsAllowed: true, alertsMissed: 0 };

  // The account the doses belong to, captured before the save: notifications
  // are only scheduled if it's still the one signed in.
  const uid = currentUid();
  const wanted: CreateReminder[] = steps.map((step) => ({
    message: step.message,
    remindDate: new Date(now + step.day * DAY_MS).toISOString(),
  }));

  let reminders: Reminder[];
  try {
    reminders = await createReminders(batch.id, wanted);
  } finally {
    void refreshReminders(queryClient, batch.id);
  }

  const notificationsAllowed = await ensureLocalNotificationPermission().catch(() => false);
  let alertsMissed = 0;
  if (notificationsAllowed) {
    for (const reminder of reminders) {
      const scheduled = await syncReminderNotification(reminder, batch.name, { askPermission: false, uid });
      const due = new Date(reminder.remindDate).getTime() > Date.now() && !reminder.isComplete;
      if (due && !scheduled) alertsMissed += 1;
    }
  }
  return { notificationsAllowed, alertsMissed };
}
