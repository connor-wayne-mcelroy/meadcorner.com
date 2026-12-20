import { z } from 'zod';

const message = z.string()
  .trim()
  .min(1, 'Reminder text is required')
  .max(500, 'Reminder text must be less than 500 characters')
  // PostgreSQL text can't hold a NUL character.
  .refine((s) => !s.includes('\0'), 'Reminder text contains an invalid character');

// datetime() accepts offsets such as +99:00 that Date can't parse, and an
// offset can move a date into year 0 or 10000 in UTC, which the database
// rejects. Either would fail with a 500, so check the UTC year here.
const remindDate = z.string()
  .datetime({ offset: true })
  .refine((s) => {
    const time = Date.parse(s);
    if (!Number.isFinite(time)) return false;
    const year = new Date(time).getUTCFullYear();
    return year >= 1 && year <= 9999;
  }, 'Invalid date');

export const createReminderSchema = z.object({
  message,
  remindDate,
});

// Bulk create, e.g. a nutrient calculator's dosing schedule. All or nothing.
export const MAX_BULK_REMINDERS = 20;
export const createRemindersSchema = z.object({
  reminders: z.array(createReminderSchema)
    .min(1, 'At least one reminder is required')
    .max(MAX_BULK_REMINDERS, `At most ${MAX_BULK_REMINDERS} reminders at a time`),
});

export const updateReminderSchema = z.object({
  message: message.optional(),
  remindDate: remindDate.optional(),
  // true stamps completedAt; false clears it.
  isComplete: z.boolean().optional(),
});

export const upcomingRemindersQuerySchema = z.object({
  // How far ahead to look. Overdue reminders are always included.
  days: z.coerce.number().int().min(0).max(365).default(7),
});

export type CreateReminder = z.infer<typeof createReminderSchema>;
export type CreateReminders = z.infer<typeof createRemindersSchema>;
export type UpdateReminder = z.infer<typeof updateReminderSchema>;
