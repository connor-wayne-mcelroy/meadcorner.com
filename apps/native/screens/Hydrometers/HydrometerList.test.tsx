import type { Hydrometer } from '@/api/hydrometers';

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { HydrometerList } from './HydrometerList';

let mockHydrometers: Partial<Hydrometer>[] | undefined;

jest.mock('@/hooks/hydrometers/useHydrometers', () => ({
  useHydrometers: () => ({ data: mockHydrometers, isPending: false, error: null }),
  useRenameHydrometer: () => ({ mutate: jest.fn(), isPending: false }),
  useArchiveHydrometer: () => ({ mutate: jest.fn() }),
  useRestoreHydrometer: () => ({ mutate: jest.fn() }),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const archivedPill: Partial<Hydrometer> = {
  id: 1, name: 'Old Pill', brand: 'rapt_pill', status: 'reporting', archivedAt: new Date().toISOString(),
  lastReadingAt: null, lastBattery: null, lastRssi: null, lastRejectionAt: null, lastRejectionReason: null, currentAttachment: null,
};

function renderList() {
  return render(
    <HydrometerList />,
  );
}

describe('HydrometerList', () => {
  beforeEach(() => { mockHydrometers = []; });

  it('waits for a first reading when there are no hydrometers', () => {
    renderList();
    expect(screen.getByText(/Waiting for your first reading/)).toBeTruthy();
  });

  it('does not claim to be waiting when every hydrometer is archived', () => {
    mockHydrometers = [archivedPill];
    renderList();
    expect(screen.queryByText(/Waiting for your first reading/)).toBeNull();
    expect(screen.getByText(/All your hydrometers are archived/)).toBeTruthy();
    expect(screen.getByText('Show archived (1)')).toBeTruthy();
  });
});
