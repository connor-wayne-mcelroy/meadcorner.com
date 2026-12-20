import { fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Reminder } from '../../../api/reminders';

const api = vi.hoisted(() => ({
  reminders: [] as Reminder[],
  updateReminder: vi.fn(async () => ({})),
  createReminder: vi.fn(async () => ({})),
  deleteReminder: vi.fn(async () => undefined),
}));

vi.mock('../../../api/reminders', () => ({
  getReminders: async () => api.reminders,
  createReminder: api.createReminder,
  updateReminder: api.updateReminder,
  deleteReminder: api.deleteReminder,
}));

import { NextUp } from './index';

const DAY = 86_400_000;

function reminder(overrides: Partial<Reminder>): Reminder {
  return {
    id: 1,
    batchId: 7,
    message: 'Rack',
    remindDate: new Date(Date.now() + 3 * DAY).toISOString(),
    isComplete: false,
    completedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function renderNextUp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <NextUp batchId={7} />
      </LocalizationProvider>
    </QueryClientProvider>,
  );
}

describe('NextUp', () => {
  beforeEach(() => {
    api.reminders = [];
    vi.clearAllMocks();
  });

  it('prompts when nothing is scheduled', async () => {
    renderNextUp();
    expect(await screen.findByText(/Nothing scheduled/)).toBeTruthy();
  });

  it('lists open reminders, flags overdue ones and hides done ones', async () => {
    api.reminders = [
      reminder({ id: 1, message: 'Check gravity', remindDate: new Date(Date.now() - 2 * DAY).toISOString() }),
      reminder({ id: 2, message: 'Rack' }),
      reminder({ id: 3, message: 'Degas', isComplete: true, completedAt: new Date().toISOString() }),
    ];
    renderNextUp();
    expect(await screen.findByText('Check gravity')).toBeTruthy();
    expect(screen.getByText('Overdue · 2 days')).toBeTruthy();
    expect(screen.getByText('In 3 days')).toBeTruthy();
    expect(screen.queryByText('Degas')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Show done (1)' }));
    expect(screen.getByText('Degas')).toBeTruthy();
  });

  it('marks a reminder done', async () => {
    api.reminders = [reminder({ id: 2, message: 'Rack' })];
    renderNextUp();
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Mark Rack done' }));
    await vi.waitFor(() => expect(api.updateReminder).toHaveBeenCalledWith(7, 2, { isComplete: true }));
  });

  it('adds a reminder from a preset', async () => {
    renderNextUp();
    fireEvent.click(await screen.findByRole('button', { name: 'Add reminder' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByText('Rack in 2 weeks'));
    const add = within(dialog).getByRole('button', { name: 'Add' });
    await vi.waitFor(() => expect(add).toBeEnabled());
    fireEvent.click(add);
    await vi.waitFor(() => expect(api.createReminder).toHaveBeenCalled());
    const [batchId, payload] = api.createReminder.mock.calls[0] as unknown as [number, { message: string; remindDate: string }];
    expect(batchId).toBe(7);
    expect(payload.message).toBe('Rack');
    const days = Math.round((new Date(payload.remindDate).getTime() - Date.now()) / DAY);
    expect(days).toBeGreaterThanOrEqual(13);
    expect(days).toBeLessThanOrEqual(14);
  });

  it('deletes after confirming', async () => {
    api.reminders = [reminder({ id: 2, message: 'Rack' })];
    renderNextUp();
    fireEvent.click(await screen.findByRole('button', { name: 'Delete Rack' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));
    await vi.waitFor(() => expect(api.deleteReminder).toHaveBeenCalledWith(7, 2));
  });
});
