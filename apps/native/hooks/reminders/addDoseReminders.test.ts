import { addDoseReminders } from './addDoseReminders';

jest.mock('@/api/reminders', () => ({
  createReminders: jest.fn(async (batchId: number, items: { message: string; remindDate: string }[]) =>
    items.map((data, i) => ({ id: i + 1, batchId, isComplete: false, ...data }))),
}));
jest.mock('@/api/client', () => ({ queryClient: {} }));
jest.mock('@/utils/notifications', () => ({ ensureLocalNotificationPermission: jest.fn(async () => true) }));
jest.mock('@/utils/reminderNotifications', () => ({
  currentUid: jest.fn(() => 'me'),
  syncReminderNotification: jest.fn(async () => true),
}));
jest.mock('./useReminders', () => ({ refreshReminders: jest.fn(async () => undefined) }));

const api = jest.requireMock('@/api/reminders') as { createReminders: jest.Mock };
const client = jest.requireMock('@/api/client') as { queryClient: object };
const lists = jest.requireMock('./useReminders') as { refreshReminders: jest.Mock };
const perms = jest.requireMock('@/utils/notifications') as { ensureLocalNotificationPermission: jest.Mock };
const notify = jest.requireMock('@/utils/reminderNotifications') as { syncReminderNotification: jest.Mock };

const DAY = 86_400_000;
const batch = { id: 7, name: 'Traditional' };
const steps = [
  { day: 1, message: '24 hours after pitch: add 2.00g Fermaid-O' },
  { day: 2, message: '48 hours after pitch: add 2.00g Fermaid-O' },
];

describe('addDoseReminders', () => {
  beforeEach(() => jest.clearAllMocks());

  it('saves the doses in one request, offset from now, and schedules a notification for each saved row', async () => {
    const before = Date.now();
    const result = await addDoseReminders(batch, steps);
    expect(result).toEqual({ notificationsAllowed: true, alertsMissed: 0 });

    expect(api.createReminders).toHaveBeenCalledTimes(1);
    const [batchId, items] = api.createReminders.mock.calls[0];
    expect(batchId).toBe(7);
    expect(items).toHaveLength(2);
    expect(items[1].message).toBe('48 hours after pitch: add 2.00g Fermaid-O');
    const offset = new Date(items[1].remindDate).getTime() - before;
    expect(offset).toBeGreaterThanOrEqual(2 * DAY);
    expect(offset).toBeLessThan(2 * DAY + 60_000);

    expect(lists.refreshReminders).toHaveBeenCalledWith(client.queryClient, 7);
    expect(notify.syncReminderNotification.mock.calls.map(([r]) => r.id)).toEqual([1, 2]);
    // Scheduled for the account captured before the save.
    expect(notify.syncReminderNotification).toHaveBeenCalledWith(
      expect.objectContaining({ batchId: 7 }), 'Traditional', { askPermission: false, uid: 'me' });
  });

  it('still saves the reminders when notifications are off', async () => {
    perms.ensureLocalNotificationPermission.mockResolvedValueOnce(false);
    expect(await addDoseReminders(batch, steps)).toEqual({ notificationsAllowed: false, alertsMissed: 0 });
    expect(api.createReminders).toHaveBeenCalledTimes(1);
    expect(notify.syncReminderNotification).not.toHaveBeenCalled();
  });

  it('counts future doses whose notification failed', async () => {
    notify.syncReminderNotification.mockResolvedValueOnce(false);
    expect(await addDoseReminders(batch, steps)).toEqual({ notificationsAllowed: true, alertsMissed: 1 });
  });

  it('does not count a dose that is already due', async () => {
    notify.syncReminderNotification.mockResolvedValueOnce(false);
    const result = await addDoseReminders(batch, [{ day: 0, message: 'At pitch' }], { now: Date.now() - 60_000 });
    expect(result.alertsMissed).toBe(0);
  });

  it('refreshes the list and schedules nothing when the save fails', async () => {
    api.createReminders.mockRejectedValueOnce(new Error('offline'));
    await expect(addDoseReminders(batch, steps)).rejects.toThrow('offline');
    expect(lists.refreshReminders).toHaveBeenCalled();
    expect(notify.syncReminderNotification).not.toHaveBeenCalled();
  });

  it('sends the same times again when retried with the first attempt\'s start', async () => {
    const now = Date.now() - 5000;
    await addDoseReminders(batch, steps, { now });
    await addDoseReminders(batch, steps, { now });
    const [[, first], [, second]] = api.createReminders.mock.calls;
    expect(second).toEqual(first);
    expect(new Date(first[0].remindDate).getTime()).toBe(now + DAY);
  });

  it('does nothing for an empty schedule', async () => {
    expect(await addDoseReminders(batch, [])).toEqual({ notificationsAllowed: true, alertsMissed: 0 });
    expect(api.createReminders).not.toHaveBeenCalled();
  });
});
