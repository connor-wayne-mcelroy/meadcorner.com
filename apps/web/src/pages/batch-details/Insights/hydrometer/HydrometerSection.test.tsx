import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { BatchHydrometerAttachment, Hydrometer } from '../../../../api/hydrometers';
import { HydrometerTile, formatGravityChange } from './HydrometerTile';

// --- module mocks for the section ---

let batchReadings: { bucketSeconds: number | null; attachments: BatchHydrometerAttachment[] } | undefined;
let hydrometers: Hydrometer[] | undefined;
const detachMutate = vi.fn();
const logMutate = vi.fn();

vi.mock('./useBatchHydrometers', () => ({
  useBatchHydrometerReadings: () => ({ data: batchReadings, isPending: batchReadings === undefined, error: null }),
  useDetachHydrometer: () => ({ mutate: detachMutate, isPending: false }),
}));
vi.mock('./useLogToJournal', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./useLogToJournal')>()),
  useLogToJournal: () => ({ mutate: logMutate, isPending: false }),
}));
vi.mock('../../../hydrometers/useHydrometers', () => ({
  useHydrometers: () => ({ data: hydrometers }),
}));
// Chart.js needs a canvas, which jsdom doesn't provide; the dialogs need a
// router and query client. Neither matters for these tests.
vi.mock('./HydrometerChart', () => ({ HydrometerChart: () => <div>chart</div> }));
vi.mock('./ConnectHydrometerDialog', () => ({ ConnectHydrometerDialog: ({ open }: { open: boolean }) => (open ? <div>connect dialog</div> : null) }));
vi.mock('./CalibrateDialog', () => ({ CalibrateDialog: () => null }));

import { HydrometerSection } from './HydrometerSection';

const batch = { id: 7, name: 'Orange Blossom Traditional', startDate: '2026-10-10T00:00:00.000Z' };

function attachment(overrides: Partial<BatchHydrometerAttachment> = {}): BatchHydrometerAttachment {
  const latestAt = new Date().toISOString();
  return {
    id: 3,
    startedAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    endedAt: null,
    gravityOffset: 0,
    isBackfill: false,
    hydrometer: { id: 1, name: 'RAPT Pill', brand: 'rapt_pill', status: 'reporting', lastReadingAt: latestAt, lastBattery: 88, lastRejectionAt: null, lastRejectionReason: null },
    latest: { readingId: 10, recordedAt: latestAt, specificGravity: 1.051, specificGravityRaw: 1.048, temperatureC: 20, },
    change24h: { specificGravity: -0.004, since: new Date(Date.now() - 86_400_000).toISOString() },
    series: [],
    ...overrides,
  };
}

const someHydrometer = { id: 1, name: 'RAPT Pill', archivedAt: null } as Hydrometer;

describe('formatGravityChange', () => {
  it('formats drops, rises and the time span', () => {
    const latest = '2026-10-18T12:00:00.000Z';
    expect(formatGravityChange({ specificGravity: -0.004, since: '2026-10-17T12:00:00.000Z' }, latest)).toBe('−0.004 over a day');
    expect(formatGravityChange({ specificGravity: 0.002, since: '2026-10-18T09:00:00.000Z' }, latest)).toBe('+0.002 over 3 hours');
    expect(formatGravityChange({ specificGravity: -0.0002, since: '2026-10-18T09:00:00.000Z' }, latest)).toBe('±0.000 over 3 hours');
    expect(formatGravityChange({ specificGravity: 0.0004, since: '2026-10-18T09:00:00.000Z' }, latest)).toBe('±0.000 over 3 hours');
    expect(formatGravityChange({ specificGravity: -0.0005, since: '2026-10-18T09:00:00.000Z' }, latest)).toBe('−0.001 over 3 hours');
    expect(formatGravityChange({ specificGravity: -0.0015, since: '2026-10-18T09:00:00.000Z' }, latest)).toBe('−0.002 over 3 hours');
    expect(formatGravityChange({ specificGravity: 0, since: '2026-10-18T09:00:00.000Z' }, latest)).toBe('±0.000 over 3 hours');
  });
});

describe('HydrometerTile', () => {
  it('shows calibrated gravity, temperature in the chosen unit, change and battery', () => {
    render(<HydrometerTile attachment={attachment({ gravityOffset: 0.003 })} unit="F" logged={false} onCalibrate={vi.fn()} onLog={vi.fn()} onDetach={vi.fn()} />);
    expect(screen.getByText('1.051')).toBeTruthy();
    expect(screen.getByText('Gravity (calibrated +0.003)')).toBeTruthy();
    expect(screen.getByText('68.0°F')).toBeTruthy();
    expect(screen.getByText('−0.004 over a day')).toBeTruthy();
    expect(screen.getByText('88%')).toBeTruthy();
  });

  it('disables calibration until there is a reading', () => {
    render(<HydrometerTile attachment={attachment({ latest: null, change24h: null })} unit="C" logged={false} onCalibrate={vi.fn()} onLog={vi.fn()} onDetach={vi.fn()} />);
    expect(screen.getByText('No readings since it was attached')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Calibrate' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('warns when the attached device is reporting readings that get rejected', () => {
    const base = attachment();
    const hydrometer = {
      ...base.hydrometer,
      lastReadingAt: new Date(Date.now() - 15 * 3_600_000).toISOString(),
      lastRejectionAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
      lastRejectionReason: 'Gravity 1.2451 is outside 0.980–1.200',
    };
    const { rerender } = render(<HydrometerTile attachment={{ ...base, hydrometer }} unit="F" logged={false} onCalibrate={vi.fn()} onLog={vi.fn()} onDetach={vi.fn()} />);
    expect(screen.getByText("A reading 2 hours ago wasn't saved: Gravity 1.2451 is outside 0.980–1.200")).toBeTruthy();

    // A detached device's later problems belong to whatever it feeds now.
    rerender(<HydrometerTile attachment={{ ...base, hydrometer, endedAt: new Date().toISOString() }} unit="F" logged={false} onCalibrate={vi.fn()} onLog={vi.fn()} onDetach={vi.fn()} />);
    expect(screen.queryByText(/wasn't saved/)).toBeNull();
  });
});

describe('HydrometerSection', () => {
  beforeEach(() => {
    batchReadings = { bucketSeconds: null, attachments: [] };
    hydrometers = [];
  });

  it('renders nothing for users without hydrometers', () => {
    const { container } = render(<HydrometerSection batch={batch} manualReadings={[]} />);
    expect(container.innerHTML).toBe('');
  });

  it('offers to connect once the user has a hydrometer', () => {
    hydrometers = [someHydrometer];
    render(<HydrometerSection batch={batch} manualReadings={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Connect a hydrometer' }));
    expect(screen.getByText('connect dialog')).toBeTruthy();
  });

  it('shows attached devices and the chart', () => {
    hydrometers = [someHydrometer];
    batchReadings = { bucketSeconds: 3600, attachments: [attachment()] };
    render(<HydrometerSection batch={batch} manualReadings={[]} />);
    expect(screen.getByText('RAPT Pill')).toBeTruthy();
    expect(screen.getByText('1.051')).toBeTruthy();
    expect(screen.getByText('chart')).toBeTruthy();
  });

  it('detaches the specific attachment shown, so a stale page cannot detach another batch', () => {
    hydrometers = [someHydrometer];
    batchReadings = { bucketSeconds: 3600, attachments: [attachment({ id: 42 })] };
    render(<HydrometerSection batch={batch} manualReadings={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Detach' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Detach' }).at(-1)!);
    expect(detachMutate).toHaveBeenCalledWith({ hydrometerId: 1, attachmentId: 42 }, expect.anything());
  });

  it('still shows a batch that has device data even if the device list is empty', () => {
    batchReadings = { bucketSeconds: 3600, attachments: [attachment({ endedAt: new Date().toISOString() })] };
    render(<HydrometerSection batch={batch} manualReadings={[]} />);
    expect(screen.getByText('chart')).toBeTruthy();
  });

  it('logs the latest reading to the Journal after confirmation', () => {
    const a = attachment();
    batchReadings = { bucketSeconds: 3600, attachments: [a] };
    render(<HydrometerSection batch={batch} manualReadings={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Log to Journal' }));
    fireEvent.click(screen.getByRole('button', { name: 'Log' }));
    expect(logMutate).toHaveBeenCalledWith(
      {
        gravity: { specificGravity: 1.051, date: a.latest!.recordedAt, notes: 'From RAPT Pill' },
        temperature: { unit: 'F', temperature: 68, date: a.latest!.recordedAt, notes: 'From RAPT Pill' },
      },
      expect.anything(),
    );
  });

  it('marks a reading that is already in the Journal as logged', () => {
    const a = attachment();
    batchReadings = { bucketSeconds: 3600, attachments: [a] };
    render(<HydrometerSection batch={batch} manualReadings={[{ date: a.latest!.recordedAt, specificGravity: 1.051 }]} />);
    expect((screen.getByRole('button', { name: 'Logged' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('recognizes a logged reading that a step feed absorbed', () => {
    const a = attachment();
    const FEED = '2026-10-12T00:00:00.000Z';
    batchReadings = { bucketSeconds: 3600, attachments: [a] };
    render(<HydrometerSection batch={batch} manualReadings={[{ date: FEED, specificGravity: 1.051, measuredAt: a.latest!.recordedAt }]} />);
    expect((screen.getByRole('button', { name: 'Logged' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
