import type { Reminder } from '@/api/reminders';

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { NextUp } from './index';

let mockReminders: Reminder[] = [];
const mockUpdate = jest.fn();

jest.mock('@/hooks/useBatch', () => ({ useBatch: () => ({ data: { id: 7, name: 'Traditional' } }) }));
jest.mock('@/hooks/reminders/useReminders', () => ({
  useReminders: () => ({ data: mockReminders, isPending: false, error: null }),
  useUpdateReminder: () => ({ mutate: mockUpdate, isPending: false }),
}));
jest.mock('./ReminderModal', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    ReminderModal: ({ visible, reminder }: { visible: boolean; reminder?: { message: string } }) =>
      visible ? <Text>{reminder ? `editing ${reminder.message}` : 'adding'}</Text> : null,
  };
});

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
  return render(
    <NextUp batchId={7} />,
  );
}

describe('NextUp', () => {
  beforeEach(() => {
    mockReminders = [];
    mockUpdate.mockClear();
  });

  it('prompts when nothing is scheduled', () => {
    renderNextUp();
    expect(screen.getByText(/Nothing scheduled/)).toBeTruthy();
  });

  it('lists open reminders, flags overdue ones and hides done ones', () => {
    mockReminders = [
      reminder({ id: 1, message: 'Check gravity', remindDate: new Date(Date.now() - 2 * DAY).toISOString() }),
      reminder({ id: 2, message: 'Rack' }),
      reminder({ id: 3, message: 'Degas', isComplete: true, completedAt: new Date().toISOString() }),
    ];
    renderNextUp();
    expect(screen.getByText('Check gravity')).toBeTruthy();
    expect(screen.getByText('Overdue · 2 days')).toBeTruthy();
    expect(screen.getByText('In 3 days')).toBeTruthy();
    expect(screen.queryByText('Degas')).toBeNull();

    fireEvent.press(screen.getByText('Show done (1)'));
    expect(screen.getByText('Degas')).toBeTruthy();
  });

  it('marks a reminder done', () => {
    mockReminders = [reminder({ id: 2, message: 'Rack' })];
    renderNextUp();
    fireEvent.press(screen.getByLabelText('Mark Rack done'));
    expect(mockUpdate).toHaveBeenCalledWith({ id: 2, data: { isComplete: true } }, expect.anything());
  });

  it('opens the editor for a tapped reminder', () => {
    mockReminders = [reminder({ id: 2, message: 'Rack' })];
    renderNextUp();
    fireEvent.press(screen.getByLabelText('Edit Rack'));
    expect(screen.getByText('editing Rack')).toBeTruthy();
  });

  it('opens the adder from the header', () => {
    renderNextUp();
    fireEvent.press(screen.getByLabelText('Add reminder'));
    expect(screen.getByText('adding')).toBeTruthy();
  });
});
