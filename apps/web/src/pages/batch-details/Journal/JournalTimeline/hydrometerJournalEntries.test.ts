import { describe, expect, it } from 'vitest';
import { describeHydrometerEntry, hydrometerJournalEntries } from './hydrometerJournalEntries';

type Input = Parameters<typeof hydrometerJournalEntries>[0][number];

function attachment(overrides: Partial<Input> = {}): Input {
  return {
    id: 5,
    startedAt: '2026-10-12T09:00:00.000Z',
    endedAt: null,
    createdAt: '2026-10-12T09:00:00.000Z',
    isBackfill: false,
    backfilledReadingCount: null,
    backfilledFrom: null,
    hydrometer: { name: 'Red Pill' },
    ...overrides,
  };
}

const isoDate = (date: string) => date.slice(0, 10);
const lines = (input: Input) => hydrometerJournalEntries([input]).map((e) => describeHydrometerEntry(e, isoDate));

describe('hydrometerJournalEntries', () => {
  it('records an open attachment as attached, at its start', () => {
    const entries = hydrometerJournalEntries([attachment()]);
    expect(entries).toEqual([
      { id: '5-attached', kind: 'attached', date: '2026-10-12T09:00:00.000Z', hydrometerName: 'Red Pill' },
    ]);
    expect(lines(attachment())).toEqual(['Red Pill attached']);
  });

  it('records attached and detached for an ended attachment', () => {
    const ended = attachment({ endedAt: '2026-10-20T18:00:00.000Z' });
    expect(hydrometerJournalEntries([ended]).map((e) => [e.id, e.date])).toEqual([
      ['5-detached', '2026-10-20T18:00:00.000Z'],
      ['5-attached', '2026-10-12T09:00:00.000Z'],
    ]);
    expect(lines(ended)).toEqual(['Red Pill detached', 'Red Pill attached']);
  });

  it('words a backfill as added readings from the first one, listed when it was added', () => {
    const backfill = attachment({
      isBackfill: true,
      backfilledReadingCount: 42,
      // The window was asked for from the 10th; the first reading is the 12th.
      startedAt: '2026-10-10T00:00:00.000Z',
      backfilledFrom: '2026-10-12T09:00:00.000Z',
      createdAt: '2026-10-14T20:00:00.000Z',
    });
    const [entry] = hydrometerJournalEntries([backfill]);
    expect(entry).toMatchObject({ id: '5-backfilled', kind: 'backfilled', date: '2026-10-14T20:00:00.000Z' });
    expect(lines(backfill)).toEqual(['Added Red Pill readings from 2026-10-12']);
  });

  it('records a backfill that found no earlier readings as a plain attach, when it was made', () => {
    const empty = attachment({
      isBackfill: true,
      backfilledReadingCount: 0,
      startedAt: '2026-10-12T09:00:00.000Z',
      createdAt: '2026-10-14T20:00:00.000Z',
    });
    expect(hydrometerJournalEntries([empty])).toEqual([
      { id: '5-attached', kind: 'attached', date: '2026-10-14T20:00:00.000Z', hydrometerName: 'Red Pill' },
    ]);
    expect(lines(empty)).toEqual(['Red Pill attached']);
  });

  it('records a detach after a backfill', () => {
    const backfill = attachment({
      isBackfill: true,
      backfilledReadingCount: 3,
      backfilledFrom: '2026-10-12T09:00:00.000Z',
      createdAt: '2026-10-14T20:00:00.000Z',
      endedAt: '2026-10-30T08:00:00.000Z',
    });
    expect(lines(backfill)).toEqual(['Red Pill detached', 'Added Red Pill readings from 2026-10-12']);
  });

  it('uses the name the API reports, so a renamed device shows its current name', () => {
    expect(lines(attachment({ hydrometer: { name: 'Basement Tilt' } }))).toEqual(['Basement Tilt attached']);
  });

  it('keeps entries for several attachments distinct', () => {
    const entries = hydrometerJournalEntries([
      attachment({ id: 1, endedAt: '2026-10-13T09:00:00.000Z' }),
      attachment({ id: 2, startedAt: '2026-10-13T09:00:00.000Z', hydrometer: { name: 'Blue Tilt' } }),
    ]);
    const ids = entries.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(['1-detached', '1-attached', '2-attached']);
  });
});

describe('same-millisecond attach and detach', () => {
  it('emits the detach before the attach so a stable newest-first sort keeps it on top', () => {
    const at = '2026-10-20T10:00:00.000Z';
    const entries = hydrometerJournalEntries([
      { id: 9, startedAt: at, endedAt: at, createdAt: at, isBackfill: false, backfilledReadingCount: null, backfilledFrom: null, hydrometer: { name: 'Red Pill' } },
    ]);
    expect(entries.map((e) => e.kind)).toEqual(['detached', 'attached']);
  });
});
