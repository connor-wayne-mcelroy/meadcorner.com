import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// vi.mock factories are hoisted above plain declarations.
const { date, query } = vi.hoisted(() => ({
  date: '2026-10-11T12:00:00.000Z',
  query: (data: unknown[]) => () => ({ data, isLoading: false, error: null }),
}));

vi.mock('./useBatchJournalData/useReadings', () => ({
  useReadings: query([{ id: 1, date, specificGravity: '1.100', isFinal: false, notes: 'reading-entry' }]),
}));
vi.mock('./useBatchJournalData/usePhReadings', () => ({
  usePhReadings: query([{ id: 2, date, phValue: '3.6', notes: 'ph-entry' }]),
}));
vi.mock('./useBatchJournalData/useTemperatureReadings', () => ({
  useTemperatureReadings: query([{ id: 3, date, temperature: '20', unit: 'C', notes: 'temperature-entry' }]),
}));
vi.mock('./useBatchJournalData/useIngredients', () => ({
  useIngredients: query([{ id: 4, date, ingredientName: 'Fermaid O', amount: '2', unitName: 'g', note: 'ingredient-entry' }]),
}));
vi.mock('./useBatchJournalData/useTastingNotes', () => ({
  useTastingNotes: query([{ id: 5, date, rating: 4, notes: 'tasting-entry' }]),
}));
vi.mock('./useBatchJournalData/useNotes', () => ({
  useNotes: query([{ id: 6, date, title: null, content: 'note-entry' }]),
}));
vi.mock('./useBatchJournalData/usePhotos', () => ({
  usePhotos: query([{ id: 7, date, url: 'https://example.com/p.jpg', caption: 'photo-entry' }]),
}));
vi.mock('./useBatchJournalData/useBottlings', () => ({
  useBottlings: query([
    { id: 8, date, bottleCount: 10, bottleSize: '750', unitAbbreviation: 'ml', carbonationTypeId: null, notes: 'bottling-entry' },
  ]),
}));
vi.mock('./useBatchJournalData/useStepFeeds', () => ({
  useStepFeeds: query([{ id: 9, date, preFeedingSg: '1.010', postFeedingSg: '1.030', ingredientsNote: null, notes: 'step-feed-entry' }]),
}));
vi.mock('../../Insights/hydrometer/useBatchHydrometers', () => ({
  useBatchHydrometerJournal: () => ({
    isLoading: false,
    error: null,
    data: {
      attachments: [
        {
          id: 10,
          startedAt: date,
          endedAt: null,
          createdAt: date,
          isBackfill: false,
          backfilledReadingCount: null,
          backfilledFrom: null,
          hydrometer: { id: 1, name: 'Red Pill' },
        },
      ],
    },
  }),
}));
vi.mock('../useCarbonationTypes', () => ({ useCarbonationTypes: () => ({ data: [] }) }));
// The edit dialogs reach Firebase Storage at import time; none open here.
vi.mock('../../../../firebase', () => ({ auth: {}, storage: {} }));

import { JournalTimeline } from './index';
import { JOURNAL_FILTER_TYPES, filterJournalEvents } from './JournalFilterBar';

// Each chip, and the text only its own entry type renders.
const chips = [
  { type: 'reading', label: 'SG Readings', text: /reading-entry/ },
  { type: 'ph-reading', label: 'pH Readings', text: /ph-entry/ },
  { type: 'temperature-reading', label: 'Temperatures', text: /temperature-entry/ },
  { type: 'ingredient', label: 'Ingredients', text: /ingredient-entry/ },
  { type: 'step-feed', label: 'Step Feeds', text: /step-feed-entry/ },
  { type: 'photo', label: 'Photos', text: /photo-entry/ },
  { type: 'tasting-note', label: 'Tastings', text: /tasting-entry/ },
  { type: 'note', label: 'Notes', text: /note-entry/ },
  { type: 'bottling', label: 'Bottlings', text: /bottling-entry/ },
  { type: 'hydrometer', label: 'Hydrometer', text: /Red Pill attached/ },
] as const;

function filterBar() {
  // The chips are the only buttons that come before the first entry card.
  return screen.getByRole('button', { name: 'SG Readings' }).parentElement!;
}

describe('journal filter chips', () => {
  it('has exactly one chip per timeline entry type', () => {
    expect([...JOURNAL_FILTER_TYPES].sort()).toEqual(chips.map(c => c.type).sort());
    render(<JournalTimeline batchId={7} units={[]} />);
    const labels = within(filterBar()).getAllByRole('button').map(b => b.textContent);
    expect(labels).toEqual(chips.map(c => c.label));
  });

  it('shows every entry type with no chip selected', () => {
    render(<JournalTimeline batchId={7} units={[]} />);
    for (const chip of chips) {
      expect(screen.getByText(chip.text)).toBeInTheDocument();
    }
  });

  it.each(chips)('the $label chip shows only $type entries', ({ label, text }) => {
    render(<JournalTimeline batchId={7} units={[]} />);
    fireEvent.click(within(filterBar()).getByRole('button', { name: label }));
    for (const other of chips) {
      if (other.text === text) {
        expect(screen.getByText(other.text)).toBeInTheDocument();
      } else {
        expect(screen.queryByText(other.text)).not.toBeInTheDocument();
      }
    }
  });

  it('combines chips and clears when the last one is toggled off', () => {
    render(<JournalTimeline batchId={7} units={[]} />);
    // FilterBar remounts on every toggle, so look the chips up fresh each time.
    const click = (name: string) => fireEvent.click(within(filterBar()).getByRole('button', { name }));
    click('Notes');
    click('Step Feeds');
    expect(screen.getByText(/note-entry/)).toBeInTheDocument();
    expect(screen.getByText(/step-feed-entry/)).toBeInTheDocument();
    expect(screen.queryByText(/tasting-entry/)).not.toBeInTheDocument();

    click('Notes');
    click('Step Feeds');
    expect(screen.getByText(/tasting-entry/)).toBeInTheDocument();
  });
});

describe('filterJournalEvents', () => {
  const events = [{ type: 'note' as const }, { type: 'tasting-note' as const }];

  it('returns everything with no filters', () => {
    expect(filterJournalEvents(events, [])).toEqual(events);
  });

  it('keeps tastings and general notes apart', () => {
    expect(filterJournalEvents(events, ['tasting-note'])).toEqual([{ type: 'tasting-note' }]);
    expect(filterJournalEvents(events, ['note'])).toEqual([{ type: 'note' }]);
  });
});
