import {
  describeFermentationStatus,
  formatFermentationStatusLabel,
  type FermentationStatus,
} from './fermentationStatus';

const NOW = new Date('2026-02-01T12:00:00.000Z').getTime();
const daysBefore = (days: number) => new Date(NOW - days * 24 * 60 * 60 * 1000).toISOString();

const status = (overrides: Partial<FermentationStatus>): FermentationStatus => ({
  state: 'unknown',
  dropPerDay: null,
  daysWithoutDrop: null,
  currentSg: null,
  lastReadingAt: daysBefore(1),
  ...overrides,
});

const label = (s: FermentationStatus | undefined, completed = false) => {
  const display = describeFermentationStatus(s, completed, NOW);
  return display ? formatFermentationStatusLabel(display) : null;
};

describe('describeFermentationStatus', () => {
  it('shows a fermenting rate in points per day', () => {
    expect(label(status({ state: 'fermenting', dropPerDay: 0.0042 }))).toBe('Fermenting · −4.2 pts/day');
  });

  it('drops a slowing rate that rounds to nothing', () => {
    expect(label(status({ state: 'slowing', dropPerDay: 0.00001 }))).toBe('Slowing');
    expect(label(status({ state: 'slowing', dropPerDay: 0.0007 }))).toBe('Slowing · −0.7 pts/day');
  });

  it('says how long a stalled batch has held, and where', () => {
    const display = describeFermentationStatus(
      status({ state: 'stalled', daysWithoutDrop: 4, currentSg: 1.04 }),
      false,
      NOW
    );

    expect(display && formatFermentationStatusLabel(display)).toBe('Stalled · no drop in 4 days');
    expect(display?.color).toBe('warning');
    expect(display?.explanation).toContain('1.040');
    expect(display?.explanation).toContain('mark fermentation complete');
  });

  it('labels a held batch stable', () => {
    expect(label(status({ state: 'stable', daysWithoutDrop: 1 }))).toBe('Stable · held 1 day');
  });

  it('takes completion from the status, not a separately cached batch flag', () => {
    // Reopened elsewhere: the fresh status says stalled, the cached batch
    // still says complete.
    expect(label(status({ state: 'stalled', daysWithoutDrop: 4 }), true)).toBe('Stalled · no drop in 4 days');
    expect(label(status({ state: 'complete' }), false)).toBe('Complete');
  });

  it('ages the last reading against now, and swaps a stale rate for that age', () => {
    const stale = describeFermentationStatus(
      status({ state: 'fermenting', dropPerDay: 0.004, lastReadingAt: daysBefore(9) }),
      false,
      NOW
    );
    expect(stale?.staleness).toBe('Last reading 9 days ago.');
    expect(stale && formatFermentationStatusLabel(stale)).toBe('Fermenting · last reading 9 days ago');
    // Old readings get no advice about the batch as it is now.
    expect(stale?.explanation).toContain('Take a fresh reading');
    expect(stale?.explanation).not.toContain('the yeast is working');

    const fresh = describeFermentationStatus(
      status({ state: 'fermenting', dropPerDay: 0.004, lastReadingAt: daysBefore(3) }),
      false,
      NOW
    );
    expect(fresh?.staleness).toBeNull();
    expect(fresh?.explanation).toContain('the yeast is working');
    expect(fresh && formatFermentationStatusLabel(fresh)).toBe('Fermenting · −4.0 pts/day');
  });

  it('counts a reading just short of four days old as stale', () => {
    const display = describeFermentationStatus(
      status({ state: 'fermenting', dropPerDay: 0.004, lastReadingAt: daysBefore(3 + 23 / 24) }),
      false,
      NOW
    );
    expect(display?.staleness).toBe('Last reading 3 days ago.');
    expect(display && formatFermentationStatusLabel(display)).toBe('Fermenting · last reading 3 days ago');
  });

  it('swaps an old hold for the reading age too, so it cannot pass for a current one', () => {
    const display = describeFermentationStatus(
      status({ state: 'stalled', daysWithoutDrop: 4, currentSg: 1.04, lastReadingAt: daysBefore(10) }),
      false,
      NOW
    );
    expect(display && formatFermentationStatusLabel(display)).toBe('Stalled · last reading 10 days ago');
    expect(display?.explanation).toContain('4 days');
    expect(display?.staleness).toBe('Last reading 10 days ago.');
  });

  it('shows nothing against an API without the field, unless the batch is complete', () => {
    expect(label(undefined)).toBeNull();
    expect(label(undefined, true)).toBe('Complete');
  });

  it('says there is no trend yet when the API cannot tell', () => {
    expect(label(status({ state: 'unknown' }))).toBe('No trend yet');
  });
});

describe('describeFermentationStatus icons', () => {
  it('pairs each state with an icon', () => {
    expect(describeFermentationStatus(status({ state: 'stalled', daysWithoutDrop: 4 }), false, NOW)?.icon).toBe('warning');
    expect(describeFermentationStatus(status({ state: 'fermenting', dropPerDay: 0.004 }), false, NOW)?.icon).toBe('bubble-chart');
  });
});
