import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import type { Hydrometer } from '../../api/hydrometers';
import { HydrometerCard, currentProblem } from './HydrometerCard';

function hydrometer(overrides: Partial<Hydrometer> = {}): Hydrometer {
  return {
    id: 1,
    brand: 'rapt_pill',
    name: 'RAPT Pill',
    externalKey: 'ec-64-c9-3c-a2-ec_hash46c67075',
    status: 'reporting',
    lastReadingAt: new Date(Date.now() - 5 * 60_000).toISOString(),
    lastBattery: 92,
    lastRssi: -60,
    lastRejectionAt: null,
    lastRejectionReason: null,
    archivedAt: null,
    createdAt: new Date().toISOString(),
    currentAttachment: null,
    ...overrides,
  };
}

function renderCard(h: Hydrometer, handlers = { onRename: vi.fn(), onArchive: vi.fn(), onRestore: vi.fn() }) {
  render(
    <MemoryRouter>
      <HydrometerCard hydrometer={h} {...handlers} />
    </MemoryRouter>,
  );
  return handlers;
}

describe('currentProblem', () => {
  const benchReason = 'Gravity 1.4219 is outside 0.980–1.200; is the hydrometer floating in liquid?';

  it('reports a rejection when no reading has been saved since', () => {
    expect(currentProblem(hydrometer({
      status: 'waiting', lastReadingAt: null,
      lastRejectionAt: new Date().toISOString(), lastRejectionReason: benchReason,
    }))).toBe(benchReason);
  });

  it('ignores a rejection that a newer saved reading has superseded', () => {
    expect(currentProblem(hydrometer({
      lastReadingAt: new Date().toISOString(),
      lastRejectionAt: new Date(Date.now() - 3_600_000).toISOString(),
      lastRejectionReason: benchReason,
    }))).toBeNull();
  });

  it('reports a rejection newer than the last saved reading', () => {
    expect(currentProblem(hydrometer({
      lastReadingAt: new Date(Date.now() - 3_600_000).toISOString(),
      lastRejectionAt: new Date().toISOString(),
      lastRejectionReason: benchReason,
    }))).toBe(benchReason);
  });
});

describe('HydrometerCard', () => {
  it('shows name, brand, status, last reading, battery and signal', () => {
    renderCard(hydrometer());
    expect(screen.getByText('RAPT Pill', { selector: 'h6' })).toBeTruthy();
    expect(screen.getByText('Reporting')).toBeTruthy();
    expect(screen.getByText(/Last reading 5 minutes ago/)).toBeTruthy();
    expect(screen.getByText('92%')).toBeTruthy();
    expect(screen.getByText('-60 dBm')).toBeTruthy();
  });

  it('explains why a new device has no saved readings', () => {
    renderCard(hydrometer({
      status: 'waiting', lastReadingAt: null, lastBattery: null, lastRssi: null,
      lastRejectionAt: new Date().toISOString(),
      lastRejectionReason: 'Gravity 1.4219 is outside 0.980–1.200; is the hydrometer floating in liquid?',
    }));
    expect(screen.getByText('Waiting for a reading')).toBeTruthy();
    expect(screen.getByText('No readings yet')).toBeTruthy();
    expect(screen.getByText(/A reading a few seconds ago wasn't saved: Gravity 1.4219/)).toBeTruthy();
    expect(screen.queryByText(/%$/)).toBeNull();
  });

  it('links the batch it feeds', () => {
    renderCard(hydrometer({
      currentAttachment: { id: 9, batchId: 42, batchName: 'Orange Blossom Traditional', startedAt: new Date().toISOString(), gravityOffset: 0 },
    }));
    expect(screen.getByRole('link', { name: 'Orange Blossom Traditional' }).getAttribute('href')).toBe('/batches/42');
  });

  it('offers archive for active devices and restore for archived ones', () => {
    const handlers = renderCard(hydrometer());
    fireEvent.click(screen.getByRole('button', { name: /actions for rapt pill/i }));
    fireEvent.click(screen.getByText('Archive'));
    expect(handlers.onArchive).toHaveBeenCalledTimes(1);
  });

  it('marks archived devices and hides their warnings', () => {
    const handlers = renderCard(hydrometer({
      archivedAt: new Date().toISOString(),
      lastReadingAt: null,
      lastRejectionAt: new Date().toISOString(),
      lastRejectionReason: 'Archived hydrometer; readings are not stored',
    }));
    expect(screen.getByText('Archived')).toBeTruthy();
    expect(screen.queryByText(/wasn't saved/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /actions for rapt pill/i }));
    fireEvent.click(screen.getByText('Restore'));
    expect(handlers.onRestore).toHaveBeenCalledTimes(1);
  });
});
