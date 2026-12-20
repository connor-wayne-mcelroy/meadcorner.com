import { JournalTimeline } from './index';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

const mockRetry = jest.fn();
let mockFailed = false;
let mockHydrometerData: { attachments: unknown[] } | undefined;
// Local time, so the formatted date doesn't depend on the runner's time zone.
const backfillStart = new Date(2026, 9, 22, 9).toISOString();
const mockNote = { id: 3, date: '2026-10-11T12:00:00.000Z', title: null, content: 'Pitched yeast' };

// Factories run before this module's constants exist, so each returns its own.
jest.mock('./useTimelineData/useNutrientAdditionsQuery', () => ({
  useNutrientAdditionsQuery: () => ({ data: [] }),
}));
jest.mock('./useTimelineData/useTastingNotes', () => ({ useTastingNotes: () => ({ data: [] }) }));
jest.mock('@/screens/BatchDetails/hooks/useReadings', () => ({
  useReadings: () => ({ data: [] }),
}));
jest.mock('./useTimelineData/usePhReadings', () => ({ usePhReadings: () => ({ data: [] }) }));
jest.mock('./useTimelineData/useTemperatureReadings', () => ({
  useTemperatureReadings: () => ({ data: [] }),
}));
jest.mock('./useTimelineData/useBottlings', () => ({ useBottlings: () => ({ data: [] }) }));
jest.mock('./useTimelineData/usePhotos', () => ({ usePhotos: () => ({ data: [] }) }));
jest.mock('./useTimelineData/useNotes', () => ({
  useNotes: () => ({
    data: mockFailed ? undefined : [mockNote],
    isError: mockFailed,
    refetch: mockRetry,
  }),
}));
jest.mock('./useTimelineData/useStepFeedsQuery', () => ({
  useStepFeedsQuery: () => ({ data: [] }),
}));
jest.mock('@/hooks/hydrometers/useHydrometers', () => ({
  useBatchHydrometerJournal: () => ({ data: mockHydrometerData }),
}));
// Bottling entries look up carbonation types through the API client, which
// loads Firebase; there are no bottlings here.
jest.mock('@/components/Journal/useCarbonationTypes', () => ({
  useCarbonationTypes: () => ({ data: [] }),
}));
// The edit modals pull in API clients and Firebase; none open here.
jest.mock('./UpdateBottlingModal', () => ({ UpdateBottlingModal: () => null }));
jest.mock('./UpdateIngredientModal', () => ({ UpdateIngredientModal: () => null }));
jest.mock('./UpdateNoteModal', () => ({ UpdateNoteModal: () => null }));
jest.mock('./UpdatePhotoModal', () => ({ UpdatePhotoModal: () => null }));
jest.mock('./UpdatePhReadingModal', () => ({ UpdatePhReadingModal: () => null }));
jest.mock('./UpdateReadingModal', () => ({ UpdateReadingModal: () => null }));
jest.mock('./UpdateStepFeedModal', () => ({ UpdateStepFeedModal: () => null }));
jest.mock('./UpdateTastingNoteModal', () => ({ UpdateTastingNoteModal: () => null }));
jest.mock('./UpdateTemperatureReadingModal', () => ({ UpdateTemperatureReadingModal: () => null }));

function renderTimeline() {
  return render(<JournalTimeline batchId={7} />);
}

describe('JournalTimeline hydrometer entries', () => {
  beforeEach(() => {
    mockFailed = false;
    mockHydrometerData = {
      attachments: [
        {
          id: 3,
          startedAt: '2026-10-12T09:00:00.000Z',
          endedAt: '2026-10-20T09:00:00.000Z',
          createdAt: '2026-10-12T09:00:00.000Z',
          isBackfill: false,
          backfilledReadingCount: null,
          backfilledFrom: null,
          hydrometer: { id: 1, name: 'Red Pill' },
        },
        {
          id: 5,
          startedAt: backfillStart,
          endedAt: null,
          createdAt: '2026-10-25T09:00:00.000Z',
          isBackfill: true,
          backfilledReadingCount: 12,
          backfilledFrom: backfillStart,
          hydrometer: { id: 2, name: 'Blue Tilt' },
        },
      ],
    };
  });

  it('offers a retry instead of calling a failed journal empty', () => {
    mockFailed = true;
    mockHydrometerData = undefined;
    renderTimeline();
    expect(screen.queryByText('No journal entries yet')).toBeNull();
    fireEvent.press(screen.getByText('Try again'));
    expect(mockRetry).toHaveBeenCalledTimes(1);
  });

  it('shows attach, detach and backfill entries alongside the rest of the journal', () => {
    renderTimeline();
    expect(screen.getByText('Red Pill attached')).toBeTruthy();
    expect(screen.getByText('Red Pill detached')).toBeTruthy();
    expect(screen.getByText('Added Blue Tilt readings from Oct 22, 2026')).toBeTruthy();
    expect(screen.getByText('Pitched yeast')).toBeTruthy();
  });

  it('shows the rest of the journal when hydrometer data is unavailable', () => {
    mockHydrometerData = undefined;
    renderTimeline();
    expect(screen.getByText('Pitched yeast')).toBeTruthy();
    expect(screen.queryByText(/attached|detached/)).toBeNull();
  });
});
