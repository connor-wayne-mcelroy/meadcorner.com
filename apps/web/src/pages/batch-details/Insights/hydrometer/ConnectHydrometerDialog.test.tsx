import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import type { Hydrometer } from '../../../../api/hydrometers';

let hydrometers: Partial<Hydrometer>[] = [];
const twoPills: Partial<Hydrometer>[] = [
  { id: 1, name: 'Idle Pill', archivedAt: null, currentAttachment: null, lastReadingAt: null },
  {
    id: 2, name: 'Busy Pill', archivedAt: null, lastReadingAt: null,
    currentAttachment: { id: 9, batchId: 99, batchName: 'Other Batch', startedAt: new Date().toISOString(), gravityOffset: 0 },
  },
];

vi.mock('../../../hydrometers/useHydrometers', () => ({
  useHydrometers: () => ({ data: hydrometers, isPending: false }),
}));
const mutate = vi.fn();
vi.mock('./useBatchHydrometers', () => ({
  useAttachHydrometer: () => ({ mutate, isPending: false, isError: false, reset: vi.fn() }),
  useBackfillPreview: () => ({ isFetching: false, isError: false, isSuccess: false }),
}));

import { ConnectHydrometerDialog } from './ConnectHydrometerDialog';

function renderDialog() {
  render(
    <MemoryRouter>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <ConnectHydrometerDialog open onClose={() => {}} batch={{ id: 7, name: 'Traditional', startDate: new Date().toISOString() }} />
      </LocalizationProvider>
    </MemoryRouter>,
  );
}

describe('ConnectHydrometerDialog', () => {
  beforeEach(() => {
    mutate.mockClear();
    hydrometers = twoPills;
  });

  it('points an account with only archived hydrometers at restoring one', () => {
    hydrometers = twoPills.map((h) => ({ ...h, archivedAt: new Date().toISOString(), currentAttachment: null }));
    renderDialog();
    expect(screen.getByText(/All your hydrometers are archived/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Restore one' }).getAttribute('href')).toBe('/hydrometers');
    expect(screen.queryByRole('button', { name: 'Connect' })).toBeNull();
  });

  it('offers earlier readings for an idle hydrometer', () => {
    renderDialog();
    fireEvent.click(screen.getByLabelText(/Idle Pill/));
    expect(screen.getByLabelText('Also add readings it sent before now')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Connect' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('hides earlier readings when the hydrometer is moving from another batch', () => {
    renderDialog();
    fireEvent.click(screen.getByLabelText(/Busy Pill/));
    expect(screen.getByText('Currently feeding Other Batch; connecting moves it here')).toBeTruthy();
    expect(screen.queryByLabelText('Also add readings it sent before now')).toBeNull();
    expect((screen.getByRole('button', { name: 'Connect' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('connects an idle hydrometer straight away', () => {
    renderDialog();
    fireEvent.click(screen.getByLabelText(/Idle Pill/));
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect(mutate).toHaveBeenCalledWith(expect.objectContaining({ hydrometerId: 1, batchId: 7 }), expect.anything());
  });

  it('asks before moving a hydrometer off another batch', () => {
    renderDialog();
    fireEvent.click(screen.getByLabelText(/Busy Pill/));
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect(mutate).not.toHaveBeenCalled();
    expect(screen.getByText('Move Busy Pill to Traditional?')).toBeTruthy();
    expect(screen.getByText(/stops recording to Other Batch/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Move' }));
    expect(mutate).toHaveBeenCalledWith(expect.objectContaining({ hydrometerId: 2, batchId: 7 }), expect.anything());
  });
});
