import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient } from './honoClient';
import {
  createReminderSchema,
  createRemindersSchema,
  updateReminderSchema,
  type CreateReminder,
  type UpdateReminder,
} from '@/schemas/reminders';

export type ReminderList = InferResponseType<typeof batchesClient[':batchId']['reminders']['$get'], 200>;
export type Reminder = ReminderList[number];

export async function getReminders(batchId: number): Promise<Reminder[]> {
  const res = await batchesClient[':batchId'].reminders.$get({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to fetch reminders: ${res.status}`);
  return (await res.json()) as Reminder[];
}

// A batch's reminders, or null when the batch is gone for the caller (404).
// Throws when it can't tell (offline, server error).
export async function getRemindersIfBatchExists(batchId: number): Promise<Reminder[] | null> {
  const res = await batchesClient[':batchId'].reminders.$get({ param: { batchId: String(batchId) } });
  if (res.status === 404) return null;
  await ensureOk(res, `Failed to fetch reminders: ${res.status}`);
  return (await res.json()) as Reminder[];
}

export async function createReminder(batchId: number, payload: CreateReminder): Promise<Reminder> {
  const body = createReminderSchema.parse(payload);
  const res = await batchesClient[':batchId'].reminders.$post({
    param: { batchId: String(batchId) },
    json: body,
  });
  await ensureOk(res, `Failed to create reminder: ${res.status}`);
  return (await res.json()) as Reminder;
}

// All or nothing. Reminders matching one already on the batch (same text and
// time) come back as the existing row, so a retry doesn't duplicate them.
export async function createReminders(batchId: number, reminders: CreateReminder[]): Promise<Reminder[]> {
  const body = createRemindersSchema.parse({ reminders });
  const res = await batchesClient[':batchId'].reminders.bulk.$post({
    param: { batchId: String(batchId) },
    json: body,
  });
  await ensureOk(res, `Failed to create reminders: ${res.status}`);
  return (await res.json()) as Reminder[];
}

export async function updateReminder(batchId: number, id: number, payload: UpdateReminder): Promise<Reminder> {
  const body = updateReminderSchema.parse(payload);
  const res = await batchesClient[':batchId'].reminders[':id'].$put({
    param: { batchId: String(batchId), id: String(id) },
    json: body,
  });
  await ensureOk(res, `Failed to update reminder: ${res.status}`);
  return (await res.json()) as Reminder;
}

export async function deleteReminder(batchId: number, id: number): Promise<void> {
  const res = await batchesClient[':batchId'].reminders[':id'].$delete({
    param: { batchId: String(batchId), id: String(id) },
  });
  await ensureOk(res, `Failed to delete reminder: ${res.status}`);
}
