import type { Reminder } from '@/api/reminders';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { remindersQueryKey, useCreateReminder, useReminders } from './useReminders';

jest.mock('@/api/reminders', () => ({
  getReminders: jest.fn(),
  createReminder: jest.fn(),
  updateReminder: jest.fn(),
  deleteReminder: jest.fn(),
}));
jest.mock('@/utils/reminderNotifications', () => ({
  cancelReminderNotification: jest.fn(async () => undefined),
  currentUid: jest.fn(() => 'me'),
  reconcileBatchReminderNotifications: jest.fn(async () => undefined),
  syncReminderNotification: jest.fn(async () => true),
}));

const api = jest.requireMock('@/api/reminders') as Record<string, jest.Mock>;
const notify = jest.requireMock('@/utils/reminderNotifications') as Record<string, jest.Mock>;

const DAY = 86_400_000;
const saved: Reminder = {
  id: 1,
  batchId: 7,
  message: 'Rack',
  remindDate: new Date(Date.now() + 3 * DAY).toISOString(),
  isComplete: false,
  completedAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function setup() {
  // No garbage-collection timers, which would keep jest running afterwards.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => ({
    list: useReminders(7, 'Traditional'),
    create: useCreateReminder(7, 'Traditional'),
  }), { wrapper });
  return { queryClient, ...hook };
}

describe('useReminders', () => {
  beforeEach(() => jest.clearAllMocks());

  it('refetches after a create that overlaps the first load, and ignores the pre-create answer', async () => {
    // The first load is still out when the reminder is created; its answer,
    // sent before the save, doesn't have it.
    let firstLoad!: (reminders: Reminder[]) => void;
    api.getReminders
      .mockImplementationOnce(() => new Promise<Reminder[]>((resolve) => { firstLoad = resolve; }))
      .mockResolvedValue([saved]);
    api.createReminder.mockResolvedValue(saved);

    const { result } = setup();
    await waitFor(() => expect(api.getReminders).toHaveBeenCalledTimes(1));
    await act(async () => {
      await result.current.create.mutateAsync({ message: 'Rack', remindDate: saved.remindDate });
    });
    await act(async () => firstLoad([]));

    await waitFor(() => expect(result.current.list.data).toEqual([saved]));
    expect(api.getReminders).toHaveBeenCalledTimes(2);
    // Only the post-create list is reconciled, so the new alert isn't cancelled.
    expect(notify.reconcileBatchReminderNotifications.mock.calls.map(([, list]) => list)).toEqual([[saved]]);
  });

  it('keeps its load errors out of the global alert; NextUp shows them inline', () => {
    api.getReminders.mockResolvedValue([]);
    const { queryClient } = setup();
    expect(queryClient.getQueryCache().find({ queryKey: remindersQueryKey(7) })?.meta).toEqual({ silentErrors: true });
  });
});
