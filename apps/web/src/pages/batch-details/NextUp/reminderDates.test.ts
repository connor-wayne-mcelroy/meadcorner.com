import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { REMINDER_PRESETS, changedReminderFields, dueLabel, isOverdue, presetDate } from './reminderDates';

const now = dayjs('2026-06-10T14:00:00');

describe('dueLabel', () => {
  it('names near days and shows a date further out', () => {
    expect(dueLabel(now.add(2, 'hour').toISOString(), now)).toBe('Today');
    expect(dueLabel(now.add(1, 'day').hour(9).toISOString(), now)).toBe('Tomorrow');
    expect(dueLabel(now.add(5, 'day').toISOString(), now)).toBe('In 5 days');
    expect(dueLabel(dayjs('2026-08-01T09:00:00').toISOString(), now)).toBe('Aug 1');
    expect(dueLabel(dayjs('2027-01-02T09:00:00').toISOString(), now)).toBe('Jan 2, 2027');
  });

  it('counts overdue days', () => {
    expect(dueLabel(now.subtract(2, 'hour').toISOString(), now)).toBe('Due today');
    expect(dueLabel(now.subtract(1, 'day').toISOString(), now)).toBe('Overdue · 1 day');
    expect(dueLabel(now.subtract(3, 'day').toISOString(), now)).toBe('Overdue · 3 days');
  });
});

describe('isOverdue', () => {
  it('is true only once the due time has passed', () => {
    expect(isOverdue(now.subtract(1, 'minute').toISOString(), now)).toBe(true);
    expect(isOverdue(now.add(1, 'minute').toISOString(), now)).toBe(false);
  });
});

describe('presetDate', () => {
  it('lands on the preset day at the reminder hour', () => {
    const [gravity, rack, bottle] = REMINDER_PRESETS;
    expect(presetDate(gravity, now).format('YYYY-MM-DD HH:mm')).toBe('2026-06-13 09:00');
    expect(presetDate(rack, now).format('YYYY-MM-DD HH:mm')).toBe('2026-06-24 09:00');
    expect(presetDate(bottle, now).format('YYYY-MM-DD HH:mm')).toBe('2026-09-10 09:00');
  });
});

describe('changedReminderFields', () => {
  const original = { message: 'Rack', remindDate: '2026-06-12T09:00:00.000Z' };

  it('keeps only what the edit changed', () => {
    expect(changedReminderFields(original, { message: 'Rack', remindDate: '2026-06-12T09:00:00Z' })).toEqual({});
    expect(changedReminderFields(original, { message: ' Rack ', remindDate: original.remindDate })).toEqual({});
    expect(changedReminderFields(original, { message: 'Rack to secondary', remindDate: original.remindDate }))
      .toEqual({ message: 'Rack to secondary' });
    expect(changedReminderFields(original, { message: 'Rack', remindDate: '2026-06-13T09:00:00.000Z' }))
      .toEqual({ remindDate: '2026-06-13T09:00:00.000Z' });
  });
});
