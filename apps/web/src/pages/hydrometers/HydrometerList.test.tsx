import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Hydrometer } from '../../api/hydrometers';

let hydrometers: Partial<Hydrometer>[] | undefined;

vi.mock('./useHydrometers', () => ({
  useHydrometers: () => ({ data: hydrometers, isPending: false, error: null }),
  useRenameHydrometer: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
  useArchiveHydrometer: () => ({ mutate: vi.fn(), isPending: false }),
  useRestoreHydrometer: () => ({ mutate: vi.fn(), isPending: false }),
}));

import { HydrometerList } from './HydrometerList';

const archivedPill: Partial<Hydrometer> = {
  id: 1, name: 'Old Pill', brand: 'rapt_pill', status: 'reporting', archivedAt: new Date().toISOString(),
  lastReadingAt: null, lastBattery: null, lastRssi: null, lastRejectionAt: null, lastRejectionReason: null, currentAttachment: null,
};

function renderList() {
  render(<MemoryRouter><HydrometerList /></MemoryRouter>);
}

describe('HydrometerList', () => {
  beforeEach(() => { hydrometers = []; });

  it('waits for a first reading when there are no hydrometers', () => {
    renderList();
    expect(screen.getByText(/Waiting for your first reading/)).toBeTruthy();
  });

  it('does not claim to be waiting when every hydrometer is archived', () => {
    hydrometers = [archivedPill];
    renderList();
    expect(screen.queryByText(/Waiting for your first reading/)).toBeNull();
    expect(screen.getByText(/All your hydrometers are archived/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Show archived \(1\)/ })).toBeTruthy();
  });
});
