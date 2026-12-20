import {
  reconcileBatchReminderNotifications,
  cancelBatchReminderNotifications,
  cancelOtherAccountsReminderNotifications,
  cancelReminderNotification,
  reconcileAllReminderNotifications,
  syncReminderNotification,
} from './reminderNotifications';

// jest.mock is hoisted above the imports, so the mocks are built inside the
// factories and fetched back with requireMock.
jest.mock('expo-notifications', () => ({
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  getPresentedNotificationsAsync: jest.fn(async () => []),
  dismissNotificationAsync: jest.fn(async () => undefined),
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));
jest.mock('@/firebaseConfig', () => ({ auth: { currentUser: { uid: 'me' } as { uid: string } | null } }));
jest.mock('@/utils/notifications', () => ({
  ensureLocalNotificationPermission: jest.fn(async () => true),
}));

const mockNotifications = jest.requireMock('expo-notifications') as Record<string, jest.Mock>;
const mockAuth = (jest.requireMock('@/firebaseConfig') as { auth: { currentUser: { uid: string } | null } }).auth;
const mockEnsurePermission = (jest.requireMock('@/utils/notifications') as { ensureLocalNotificationPermission: jest.Mock })
  .ensureLocalNotificationPermission;

const DAY = 86_400_000;

function reminder(overrides: Partial<Parameters<typeof syncReminderNotification>[0]> = {}) {
  return {
    id: 5,
    batchId: 7,
    message: 'Rack',
    remindDate: new Date(Date.now() + 3 * DAY).toISOString(),
    isComplete: false,
    ...overrides,
  };
}

describe('syncReminderNotification', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockEnsurePermission.mockResolvedValue(true);
    mockAuth.currentUser = { uid: 'me' };
  });

  it('schedules a future reminder under its id at its due date', async () => {
    const r = reminder();
    expect(await syncReminderNotification(r, 'Traditional')).toBe(true);
    expect(mockNotifications.scheduleNotificationAsync).toHaveBeenCalledWith({
      identifier: 'reminder-5',
      content: {
        title: 'Reminder: Traditional',
        body: 'Rack',
        data: { reminderId: 5, batchId: 7, uid: 'me', remindDate: r.remindDate, batchName: 'Traditional' },
      },
      trigger: { type: 'date', date: new Date(r.remindDate), channelId: 'default' },
    });
  });

  it('cancels instead of scheduling a done or already-due reminder', async () => {
    expect(await syncReminderNotification(reminder({ isComplete: true }))).toBe(false);
    expect(await syncReminderNotification(reminder({ remindDate: new Date(Date.now() - DAY).toISOString() }))).toBe(false);
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(mockNotifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(2);
    expect(mockNotifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('reminder-5');
    expect(mockEnsurePermission).not.toHaveBeenCalled();
  });

  it('skips scheduling without permission', async () => {
    mockEnsurePermission.mockResolvedValue(false);
    expect(await syncReminderNotification(reminder())).toBe(false);
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('checks without asking when told not to ask', async () => {
    mockNotifications.getPermissionsAsync.mockResolvedValueOnce({ granted: false });
    expect(await syncReminderNotification(reminder(), undefined, { askPermission: false })).toBe(false);
    expect(mockEnsurePermission).not.toHaveBeenCalled();
  });

  it('schedules nothing when the saving account is no longer signed in', async () => {
    mockAuth.currentUser = { uid: 'next' };
    expect(await syncReminderNotification(reminder(), 'Traditional', { uid: 'me' })).toBe(false);
    mockAuth.currentUser = null;
    expect(await syncReminderNotification(reminder(), 'Traditional', { uid: 'me' })).toBe(false);
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('cancels again if the account changes while scheduling', async () => {
    mockNotifications.scheduleNotificationAsync.mockImplementationOnce(async () => {
      mockAuth.currentUser = null;
      return 'id';
    });
    expect(await syncReminderNotification(reminder(), 'Traditional', { uid: 'me' })).toBe(false);
    expect(mockNotifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('reminder-5');
  });

  it('swallows scheduling errors', async () => {
    mockNotifications.scheduleNotificationAsync.mockRejectedValueOnce(new Error('boom'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await syncReminderNotification(reminder())).toBe(false);
    warn.mockRestore();
  });
});

describe('cancelReminderNotification', () => {
  it('cancels by reminder id', async () => {
    await cancelReminderNotification(9, 7);
    expect(mockNotifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('reminder-9');
  });
});

describe('bulk cancelling', () => {
  // A batch id of its own: cancelling marks the batch deleted for the rest of the run.
  const scheduled = [
    { identifier: 'reminder-1', content: { data: { reminderId: 1, batchId: 70, uid: 'me' } } },
    { identifier: 'reminder-2', content: { data: { reminderId: 2, batchId: 8, uid: 'me' } } },
    { identifier: 'reminder-3', content: { data: { reminderId: 3, batchId: 70, uid: 'someone' } } },
    { identifier: 'reminder-4', content: { data: { reminderId: 4, batchId: 9 } } },
    // Not a reminder: left alone.
    { identifier: 'other', content: { data: { batchId: 70 } } },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValue(scheduled);
  });

  const cancelled = () => mockNotifications.cancelScheduledNotificationAsync.mock.calls.map(([id]) => id).sort();

  it('cancels a deleted batch\'s reminders', async () => {
    await cancelBatchReminderNotifications(70);
    expect(cancelled()).toEqual(['reminder-1', 'reminder-3']);
  });

  it('cancels every reminder on sign-out', async () => {
    await cancelOtherAccountsReminderNotifications(null);
    expect(cancelled()).toEqual(['reminder-1', 'reminder-2', 'reminder-3', 'reminder-4']);
  });

  it('dismisses reminder notifications already shown, and nothing else', async () => {
    const shown = (identifier: string, data: Record<string, unknown>) => ({ request: { identifier, content: { data } } });
    mockNotifications.getPresentedNotificationsAsync.mockResolvedValueOnce([
      shown('reminder-1', { reminderId: 1, batchId: 70, uid: 'me' }),
      shown('other', { batchId: 70 }),
    ]);
    await cancelOtherAccountsReminderNotifications(null);
    expect(mockNotifications.dismissNotificationAsync.mock.calls).toEqual([['reminder-1']]);
  });

  it('keeps the signed-in account\'s reminders', async () => {
    await cancelOtherAccountsReminderNotifications('me');
    expect(cancelled()).toEqual(['reminder-3', 'reminder-4']);
  });

  it('swallows errors', async () => {
    mockNotifications.getAllScheduledNotificationsAsync.mockRejectedValueOnce(new Error('boom'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(cancelBatchReminderNotifications(70)).resolves.toBeUndefined();
    warn.mockRestore();
  });
});

describe('reconcileBatchReminderNotifications', () => {
  const due = new Date(Date.now() + 3 * DAY).toISOString();
  const pending = (id: number, overrides: Record<string, unknown> = {}) => ({
    identifier: `reminder-${id}`,
    content: { body: 'Rack', data: { reminderId: id, batchId: 7, uid: 'me', remindDate: due, batchName: 'Traditional', ...overrides } },
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockAuth.currentUser = { uid: 'me' };
  });

  it('cancels deleted and done reminders, reschedules edited ones, leaves current ones', async () => {
    mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValue([
      pending(1), // unchanged
      pending(2), // deleted elsewhere
      pending(3), // marked done elsewhere
      pending(4), // moved elsewhere
      pending(5, { batchId: 8 }), // another batch
      pending(6, { uid: 'someone' }), // another account
    ]);
    const later = new Date(Date.now() + 5 * DAY).toISOString();
    await reconcileBatchReminderNotifications(7, [
      reminder({ id: 1, remindDate: due }),
      reminder({ id: 3, remindDate: due, isComplete: true }),
      reminder({ id: 4, remindDate: later }),
      reminder({ id: 6, remindDate: due, isComplete: true }),
    ]);

    const cancelled = mockNotifications.cancelScheduledNotificationAsync.mock.calls.map(([id]) => id).sort();
    expect(cancelled).toEqual(['reminder-2', 'reminder-3']);
    expect(mockNotifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(mockNotifications.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({
      identifier: 'reminder-4',
      content: expect.objectContaining({ title: 'Reminder: Traditional' }),
      trigger: expect.objectContaining({ date: new Date(later) }),
    }));
  });

  it('schedules open future reminders that have no notification yet, e.g. after a failed schedule', async () => {
    mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValue([]);
    await reconcileBatchReminderNotifications(7, [
      reminder({ id: 8, remindDate: due }),
      reminder({ id: 9, remindDate: due, isComplete: true }),
      reminder({ id: 10, remindDate: new Date(Date.now() - DAY).toISOString() }),
    ], 'Traditional');
    expect(mockNotifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(mockNotifications.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({
      identifier: 'reminder-8',
      content: expect.objectContaining({ title: 'Reminder: Traditional' }),
    }));
    expect(mockNotifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
    expect(mockEnsurePermission).not.toHaveBeenCalled();
  });

  it('does nothing when signed out', async () => {
    mockAuth.currentUser = null;
    await reconcileBatchReminderNotifications(7, [reminder({ id: 8, remindDate: due })]);
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('drops a queued pass once another account has signed in', async () => {
    mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValue([]);
    // An earlier pass is still running when this account's list is queued.
    let list!: (value: unknown[]) => void;
    mockNotifications.getAllScheduledNotificationsAsync.mockImplementationOnce(
      () => new Promise((resolve) => { list = resolve; }));
    const earlier = reconcileBatchReminderNotifications(20, []);
    const queued = reconcileBatchReminderNotifications(21, [reminder({ id: 22, batchId: 21, remindDate: due })], 'Mine');
    await new Promise((resolve) => setTimeout(resolve, 0));
    mockAuth.currentUser = { uid: 'next' };
    list([]);
    await Promise.all([earlier, queued]);
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('works for the account it was given, not the one signed in when queued', async () => {
    mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValue([]);
    await reconcileBatchReminderNotifications(23, [reminder({ id: 24, batchId: 23, remindDate: due })], 'B', { uid: 'someone' });
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('lets a newer pass see and cancel what an older one scheduled', async () => {
    const live: { identifier: string; content: unknown }[] = [];
    mockNotifications.scheduleNotificationAsync.mockImplementation(async (req: { identifier: string; content: unknown }) => {
      live.push(req);
      return req.identifier;
    });
    mockNotifications.cancelScheduledNotificationAsync.mockImplementation(async (id: string) => {
      live.splice(live.findIndex((n) => n.identifier === id), 1);
    });
    mockNotifications.getAllScheduledNotificationsAsync.mockImplementation(async () => [...live]);
    // The older list has reminder 12; the newer one shows it deleted.
    const older = reconcileBatchReminderNotifications(9, [reminder({ id: 12, batchId: 9, remindDate: due })], 'B');
    const newer = reconcileBatchReminderNotifications(9, [], 'B');
    await Promise.all([older, newer]);
    expect(live).toEqual([]);
    mockNotifications.scheduleNotificationAsync.mockImplementation(async () => 'id');
    mockNotifications.cancelScheduledNotificationAsync.mockImplementation(async () => undefined);
    mockNotifications.getAllScheduledNotificationsAsync.mockImplementation(async () => []);
  });

  it('stops once a save on this device supersedes its list', async () => {
    let list!: (value: unknown[]) => void;
    mockNotifications.getAllScheduledNotificationsAsync.mockImplementationOnce(
      () => new Promise((resolve) => { list = resolve; }));
    // Stale list: reminder 11 still open. Meanwhile it's marked done here.
    const reconciling = reconcileBatchReminderNotifications(7, [reminder({ id: 11, remindDate: due })]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await syncReminderNotification(reminder({ id: 11, remindDate: due, isComplete: true }));
    list([]);
    await reconciling;
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});

describe('reconcileAllReminderNotifications', () => {
  const due = new Date(Date.now() + 3 * DAY).toISOString();
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuth.currentUser = { uid: 'me' };
    const pending = (id: number, batchId: number) => ({
      identifier: `reminder-${id}`,
      content: { body: 'Rack', data: { reminderId: id, batchId, uid: 'me', remindDate: due, batchName: 'B' } },
    });
    mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValue([pending(1, 80), pending(2, 81), pending(3, 82)]);
  });

  it('cancels gone batches, reconciles the rest, and skips ones it couldn\'t fetch', async () => {
    const fetchReminders = jest.fn(async (batchId: number) => {
      if (batchId === 82) throw new Error('offline');
      if (batchId === 80) return null;
      return [reminder({ id: 2, batchId: 81, remindDate: due, isComplete: true })];
    });
    await reconcileAllReminderNotifications(fetchReminders);
    expect(fetchReminders.mock.calls.map(([id]) => id).sort()).toEqual([80, 81, 82]);
    const cancelled = mockNotifications.cancelScheduledNotificationAsync.mock.calls.map(([id]) => id).sort();
    expect(cancelled).toEqual(['reminder-1', 'reminder-2']);
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('fetches again rather than reconcile a list read before a save on this device', async () => {
    mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValue([{
      identifier: 'reminder-30',
      content: { body: 'Rack', data: { reminderId: 30, batchId: 83, uid: 'me', remindDate: due, batchName: 'B' } },
    }]);
    const open = reminder({ id: 30, batchId: 83, remindDate: due });
    const done = { ...open, isComplete: true };
    const fetchReminders = jest.fn(async () => {
      if (fetchReminders.mock.calls.length > 1) return [done];
      // The server answered with the reminder still open; before the answer
      // arrives, it's marked done here, which cancels its alert.
      await syncReminderNotification(done, 'B');
      mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValue([]);
      return [open];
    });
    await reconcileAllReminderNotifications(fetchReminders);
    expect(fetchReminders).toHaveBeenCalledTimes(2);
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('leaves a batch alone if every fetch overlaps a save', async () => {
    mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValue([{
      identifier: 'reminder-31',
      content: { body: 'Rack', data: { reminderId: 31, batchId: 84, uid: 'me', remindDate: due, batchName: 'B' } },
    }]);
    const open = reminder({ id: 31, batchId: 84, remindDate: due });
    const fetchReminders = jest.fn(async () => {
      await syncReminderNotification({ ...open, isComplete: true }, 'B');
      mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValue([]);
      return [open];
    });
    await reconcileAllReminderNotifications(fetchReminders);
    expect(fetchReminders).toHaveBeenCalledTimes(3);
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});

describe('ordering', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuth.currentUser = { uid: 'me' };
    mockEnsurePermission.mockResolvedValue(true);
  });

  it('runs a cancel asked for during a pending schedule after it, so the cancel wins', async () => {
    let grant!: (granted: boolean) => void;
    mockEnsurePermission.mockImplementationOnce(() => new Promise<boolean>((resolve) => { grant = resolve; }));

    const scheduling = syncReminderNotification(reminder(), 'Traditional');
    const cancelling = cancelReminderNotification(5, 7);
    await Promise.resolve();
    expect(mockNotifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();

    grant(true);
    await Promise.all([scheduling, cancelling]);
    const scheduledAt = mockNotifications.scheduleNotificationAsync.mock.invocationCallOrder[0];
    const cancelledAt = mockNotifications.cancelScheduledNotificationAsync.mock.invocationCallOrder[0];
    expect(cancelledAt).toBeGreaterThan(scheduledAt);
  });

  it('lets a pending schedule land before a bulk cancel runs', async () => {
    let grant!: (granted: boolean) => void;
    mockEnsurePermission.mockImplementationOnce(() => new Promise<boolean>((resolve) => { grant = resolve; }));
    mockNotifications.getAllScheduledNotificationsAsync.mockImplementation(async () =>
      mockNotifications.scheduleNotificationAsync.mock.calls.map(([req]) => req));

    const scheduling = syncReminderNotification(reminder({ batchId: 71 }), 'Traditional');
    await new Promise((resolve) => setTimeout(resolve, 0));
    const cancelling = cancelBatchReminderNotifications(71);
    grant(true);
    await Promise.all([scheduling, cancelling]);
    expect(mockNotifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('reminder-5');
  });

  it('schedules nothing for a batch deleted while its save was in flight', async () => {
    mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValue([]);
    await cancelBatchReminderNotifications(42);
    expect(await syncReminderNotification(reminder({ batchId: 42 }), 'Gone')).toBe(false);
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('undoes a schedule whose batch was deleted during the permission check', async () => {
    let grant!: (granted: boolean) => void;
    mockEnsurePermission.mockImplementationOnce(() => new Promise<boolean>((resolve) => { grant = resolve; }));
    mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValue([]);
    const scheduling = syncReminderNotification(reminder({ id: 50, batchId: 43 }), 'Gone');
    await new Promise((resolve) => setTimeout(resolve, 0));
    const cancelling = cancelBatchReminderNotifications(43);
    grant(true);
    expect(await scheduling).toBe(false);
    await cancelling;
    expect(mockNotifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('reminder-50');
  });
});
