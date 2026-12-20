import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { Reminder } from '../../../api/reminders';

const api = vi.hoisted(() => ({
  getReminders: vi.fn(),
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn(),
}));
vi.mock('../../../api/reminders', () => api);

import { useCreateReminder, useReminders } from './useReminders';

const saved: Reminder = {
  id: 1,
  batchId: 7,
  message: 'Rack',
  remindDate: new Date(Date.now() + 3 * 86_400_000).toISOString(),
  isComplete: false,
  completedAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('useReminders', () => {
  it('refetches after a create that overlaps the first load, and ignores the pre-create answer', async () => {
    // The first load is still out when the reminder is created; its answer,
    // sent before the save, doesn't have it.
    let firstLoad!: (reminders: Reminder[]) => void;
    api.getReminders
      .mockImplementationOnce(() => new Promise<Reminder[]>((resolve) => { firstLoad = resolve; }))
      .mockResolvedValue([saved]);
    api.createReminder.mockResolvedValue(saved);

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => ({ list: useReminders(7), create: useCreateReminder(7) }), { wrapper });

    await waitFor(() => expect(api.getReminders).toHaveBeenCalledTimes(1));
    await act(async () => {
      await result.current.create.mutateAsync({ message: 'Rack', remindDate: saved.remindDate });
    });
    await act(async () => firstLoad([]));

    await waitFor(() => expect(result.current.list.data).toEqual([saved]));
    expect(api.getReminders).toHaveBeenCalledTimes(2);
  });
});
