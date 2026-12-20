import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type HydrometerResult = { data?: { attachments: unknown[] }; isLoading: boolean; error: Error | null };

let hydrometerResult: HydrometerResult;
const note = { id: 1, date: '2026-10-11T12:00:00.000Z', title: null, content: 'Pitched yeast' };

function emptyQuery() {
  return { data: [], isLoading: false, error: null };
}

vi.mock('./useBatchJournalData/useReadings', () => ({ useReadings: emptyQuery }));
vi.mock('./useBatchJournalData/usePhReadings', () => ({ usePhReadings: emptyQuery }));
vi.mock('./useBatchJournalData/useTemperatureReadings', () => ({ useTemperatureReadings: emptyQuery }));
vi.mock('./useBatchJournalData/useIngredients', () => ({ useIngredients: emptyQuery }));
vi.mock('./useBatchJournalData/useTastingNotes', () => ({ useTastingNotes: emptyQuery }));
vi.mock('./useBatchJournalData/useNotes', () => ({ useNotes: () => ({ data: [note], isLoading: false, error: null }) }));
vi.mock('./useBatchJournalData/usePhotos', () => ({ usePhotos: emptyQuery }));
vi.mock('./useBatchJournalData/useBottlings', () => ({ useBottlings: emptyQuery }));
vi.mock('./useBatchJournalData/useStepFeeds', () => ({ useStepFeeds: emptyQuery }));
vi.mock('../../Insights/hydrometer/useBatchHydrometers', () => ({
  useBatchHydrometerJournal: () => hydrometerResult,
}));
vi.mock('../useCarbonationTypes', () => ({ useCarbonationTypes: () => ({ data: [] }) }));
// The edit dialogs reach Firebase Storage at import time; none open here.
vi.mock('../../../../firebase', () => ({ auth: {}, storage: {} }));

import { JournalTimeline } from './index';

describe('JournalTimeline hydrometer entries', () => {
  beforeEach(() => {
    hydrometerResult = {
      isLoading: false,
      error: null,
      data: {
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
        ],
      },
    };
  });

  it('shows attach and detach entries alongside the rest of the journal', () => {
    render(<JournalTimeline batchId={7} units={[]} />);
    expect(screen.getByText('Red Pill attached')).toBeInTheDocument();
    expect(screen.getByText('Red Pill detached')).toBeInTheDocument();
    expect(screen.getByText('Pitched yeast')).toBeInTheDocument();
  });

  it('filters to hydrometer entries with the Hydrometer chip', () => {
    render(<JournalTimeline batchId={7} units={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Hydrometer' }));
    expect(screen.getByText('Red Pill attached')).toBeInTheDocument();
    expect(screen.queryByText('Pitched yeast')).not.toBeInTheDocument();
  });

  it('shows the rest of the journal while hydrometer history is loading', () => {
    hydrometerResult = { isLoading: true, error: null, data: undefined };
    render(<JournalTimeline batchId={7} units={[]} />);
    expect(screen.getByText('Pitched yeast')).toBeInTheDocument();
  });

  it('still shows the journal when hydrometer data fails to load', () => {
    hydrometerResult = { isLoading: false, error: new Error('boom'), data: undefined };
    render(<JournalTimeline batchId={7} units={[]} />);
    expect(screen.getByText('Pitched yeast')).toBeInTheDocument();
    expect(screen.queryByText(/Failed to load/)).not.toBeInTheDocument();
  });
});
