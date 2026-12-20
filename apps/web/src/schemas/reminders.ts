import { z } from 'zod';

const message = z.string()
  .trim()
  .min(1, 'Reminder text is required')
  .max(500, 'Reminder text must be less than 500 characters');

export const createReminderSchema = z.object({
  message,
  remindDate: z.string().datetime({ offset: true }),
});

export const updateReminderSchema = z.object({
  message: message.optional(),
  remindDate: z.string().datetime({ offset: true }).optional(),
  isComplete: z.boolean().optional(),
});

export type CreateReminder = z.infer<typeof createReminderSchema>;
export type UpdateReminder = z.infer<typeof updateReminderSchema>;
