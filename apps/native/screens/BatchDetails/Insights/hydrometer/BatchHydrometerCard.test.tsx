import type { BatchHydrometerAttachment, Hydrometer } from '@/api/hydrometers';

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { BatchHydrometerCard } from './BatchHydrometerCard';

let mockBatchReadings: { bucketSeconds: number | null; attachments: BatchHydrometerAttachment[] } | undefined;
let mockHydrometers: Hydrometer[] | undefined;
const mockDetach = jest.fn();
const mockLog = jest.fn();

jest.mock('@/hooks/hydrometers/useHydrometers', () => ({
  useUid: () => 'user-1',
  batchReadingsKey: (uid: string, id: number) => ['batch-hydrometer-readings', uid, id],
  useBatchHydrometerReadings: () => ({ data: mockBatchReadings, isPending: mockBatchReadings === undefined, error: null }),
  useHydrometers: () => ({ data: mockHydrometers }),
  useDetachHydrometer: () => ({ mutate: mockDetach }),
}));
jest.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries: jest.fn() }) }));
jest.mock('expo-router', () => ({ useFocusEffect: () => {} }));
jest.mock('@/api/readings', () => ({}));
jest.mock('@/api/temperatureReadings', () => ({}));
jest.mock('@/utils/queryInvalidation', () => ({}));
jest.mock('./useLogToJournal', () => ({
  ...jest.requireActual('./useLogToJournal'),
  useLogToJournal: () => ({ mutate: mockLog, isPending: false }),
}));
jest.mock('./DeviceChart', () => ({ DeviceChart: () => null }));
jest.mock('./ConnectHydrometerModal', () => ({ ConnectHydrometerModal: () => null }));
jest.mock('./CalibrateModal', () => ({ CalibrateModal: () => null }));

function renderCard(manualReadings: { date: string; specificGravity: number; measuredAt?: string }[] = []) {
  return render(
    <BatchHydrometerCard batch={batch} manualReadings={manualReadings} />,
  );
}

const batch = { id: 7, name: 'Traditional', startDate: '2026-10-10T00:00:00.000Z' };

function attachment(overrides: Partial<BatchHydrometerAttachment> = {}): BatchHydrometerAttachment {
  const now = new Date().toISOString();
  return {
    id: 42,
    startedAt: now,
    endedAt: null,
    gravityOffset: 0.003,
    isBackfill: false,
    hydrometer: { id: 1, name: 'RAPT Pill', brand: 'rapt_pill', status: 'reporting', lastReadingAt: now, lastBattery: 88 },
    latest: { readingId: 10, recordedAt: now, specificGravity: 1.051, specificGravityRaw: 1.048, temperatureC: 20 },
    change24h: null,
    series: [],
    ...overrides,
  } as BatchHydrometerAttachment;
}

describe('BatchHydrometerCard', () => {
  beforeEach(() => {
    mockBatchReadings = { bucketSeconds: null, attachments: [] };
    mockHydrometers = [];
    mockDetach.mockReset();
    mockLog.mockReset();
  });

  it('renders nothing for users without hydrometers', () => {
    renderCard();
    expect(screen.toJSON()).toBeNull();
  });

  it('offers to connect once the user has a hydrometer', () => {
    mockHydrometers = [{ id: 1, name: 'RAPT Pill', archivedAt: null } as Hydrometer];
    renderCard();
    expect(screen.getByText('Connect a hydrometer')).toBeTruthy();
  });

  it('shows the attached device with calibrated gravity and °F temperature', () => {
    mockHydrometers = [{ id: 1, name: 'RAPT Pill', archivedAt: null } as Hydrometer];
    mockBatchReadings = { bucketSeconds: 3600, attachments: [attachment()] };
    renderCard();
    expect(screen.getByText('1.051')).toBeTruthy();
    expect(screen.getByText('Gravity (calibrated +0.003)')).toBeTruthy();
    expect(screen.getByText('68.0°F')).toBeTruthy();
  });

  it('still shows a batch with device data even if the device list is empty', () => {
    mockBatchReadings = { bucketSeconds: 3600, attachments: [attachment()] };
    renderCard();
    expect(screen.getByText('Hydrometer')).toBeTruthy();
  });

  it('detaches the specific attachment shown after confirmation', () => {
    const { Alert } = jest.requireActual('react-native');
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((...args: unknown[]) => {
      const buttons = args[2] as { text: string; onPress?: () => void }[];
      buttons.find((b) => b.text === 'Detach')?.onPress?.();
    });
    mockHydrometers = [{ id: 1, name: 'RAPT Pill', archivedAt: null } as Hydrometer];
    mockBatchReadings = { bucketSeconds: 3600, attachments: [attachment()] };
    renderCard();
    fireEvent.press(screen.getByText('Detach'));
    expect(mockDetach).toHaveBeenCalledWith({ hydrometerId: 1, attachmentId: 42 }, expect.anything());
    alertSpy.mockRestore();
  });

  it('logs the latest reading to the Journal after confirmation', () => {
    const { Alert } = jest.requireActual('react-native');
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((...args: unknown[]) => {
      const buttons = args[2] as { text: string; onPress?: () => void }[];
      buttons.find((b) => b.text === 'Log')?.onPress?.();
    });
    const a = attachment();
    mockBatchReadings = { bucketSeconds: 3600, attachments: [a] };
    renderCard();
    fireEvent.press(screen.getByText('Log to Journal'));
    expect(mockLog).toHaveBeenCalledWith(
      {
        gravity: { specificGravity: 1.051, date: a.latest!.recordedAt, notes: 'From RAPT Pill' },
        temperature: { unit: 'F', temperature: 68, date: a.latest!.recordedAt, notes: 'From RAPT Pill' },
      },
      expect.anything(),
    );
    alertSpy.mockRestore();
  });

  it('marks a reading that is already in the Journal as logged', () => {
    const a = attachment();
    mockBatchReadings = { bucketSeconds: 3600, attachments: [a] };
    renderCard([{ date: a.latest!.recordedAt, specificGravity: 1.051 }]);
    expect(screen.getByText('Logged')).toBeTruthy();
    expect(screen.queryByText('Log to Journal')).toBeNull();
  });

  it('recognizes a logged reading that a step feed absorbed', () => {
    const a = attachment();
    const FEED = '2026-10-12T00:00:00.000Z';
    mockBatchReadings = { bucketSeconds: 3600, attachments: [a] };
    renderCard([{ date: FEED, specificGravity: 1.051, measuredAt: a.latest!.recordedAt }]);
    expect(screen.getByText('Logged')).toBeTruthy();
  });
});
