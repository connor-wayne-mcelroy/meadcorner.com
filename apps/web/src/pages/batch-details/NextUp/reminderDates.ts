import dayjs, { type Dayjs } from 'dayjs';

// Reminders picked by day fire at this local hour, so a reminder for "the
// 14th" isn't overdue the moment the 14th starts.
export const REMINDER_HOUR = 9;

export interface ReminderPreset {
  label: string;
  message: string;
  amount: number;
  unit: 'day' | 'week' | 'month';
}

export const REMINDER_PRESETS: ReminderPreset[] = [
  { label: 'Check gravity in 3 days', message: 'Check gravity', amount: 3, unit: 'day' },
  { label: 'Rack in 2 weeks', message: 'Rack', amount: 2, unit: 'week' },
  { label: 'Bottle in 3 months', message: 'Bottle', amount: 3, unit: 'month' },
];

export function atReminderHour(day: Dayjs): Dayjs {
  return day.hour(REMINDER_HOUR).minute(0).second(0).millisecond(0);
}

export function presetDate(preset: ReminderPreset, now: Dayjs = dayjs()): Dayjs {
  return atReminderHour(now.add(preset.amount, preset.unit));
}

export function isOverdue(remindDate: string, now: Dayjs = dayjs()): boolean {
  return dayjs(remindDate).isBefore(now);
}

// "Overdue · 3 days", "Today", "Tomorrow", "In 5 days", or a date past two weeks.
export function dueLabel(remindDate: string, now: Dayjs = dayjs()): string {
  const due = dayjs(remindDate);
  const days = due.startOf('day').diff(now.startOf('day'), 'day');
  if (due.isBefore(now)) {
    if (days === 0) return 'Due today';
    return `Overdue · ${-days} day${days === -1 ? '' : 's'}`;
  }
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 14) return `In ${days} days`;
  return due.year() === now.year() ? due.format('MMM D') : due.format('MMM D, YYYY');
}

/**
 * The fields of an edit that differ from the reminder as it was loaded. An
 * edit sends only these, so it can't put back a value changed on another
 * device since the editor opened.
 */
export function changedReminderFields(
  original: { message: string; remindDate: string },
  edited: { message: string; remindDate: string },
): { message?: string; remindDate?: string } {
  const changes: { message?: string; remindDate?: string } = {};
  if (edited.message.trim() !== original.message) changes.message = edited.message;
  if (new Date(edited.remindDate).getTime() !== new Date(original.remindDate).getTime()) {
    changes.remindDate = edited.remindDate;
  }
  return changes;
}
