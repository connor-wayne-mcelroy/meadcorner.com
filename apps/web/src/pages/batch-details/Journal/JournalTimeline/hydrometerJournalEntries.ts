import type { BatchHydrometerJournalAttachment } from '../../../../api/hydrometers';

// One journal line about a hydrometer: it was attached, detached, or its
// earlier readings were added to the batch (a backfilled attachment). Derived
// from the batch's attachments (the API leaves out empty intervals);
// individual device readings never appear.
export type HydrometerJournalEntry = {
  // Stable across refetches and unique per attachment and kind.
  id: string;
  date: string;
  hydrometerName: string;
} & (
  | { kind: 'attached' | 'detached' }
  // readingsFrom: where the added readings start.
  | { kind: 'backfilled'; readingsFrom: string }
);

type AttachmentFields = Omit<BatchHydrometerJournalAttachment, 'hydrometer'> & {
  hydrometer: Pick<BatchHydrometerJournalAttachment['hydrometer'], 'name'>;
};

export function hydrometerJournalEntries(attachments: readonly AttachmentFields[]): HydrometerJournalEntry[] {
  const entries: HydrometerJournalEntry[] = [];
  for (const attachment of attachments) {
    const hydrometerName = attachment.hydrometer.name;
    const addedReadings = (attachment.backfilledReadingCount ?? 0) > 0;
    const startIndex = entries.length;
    if (attachment.isBackfill && addedReadings) {
      entries.push({
        id: `${attachment.id}-backfilled`,
        kind: 'backfilled',
        // Listed when the user added it; the text says where the readings
        // start (the first one added; the requested window may start earlier).
        date: attachment.createdAt,
        hydrometerName,
        readingsFrom: attachment.backfilledFrom ?? attachment.startedAt,
      });
    } else if (attachment.isBackfill) {
      // The window held no readings: don't claim any were added. It reads as
      // an ordinary attach, made when it was made.
      entries.push({
        id: `${attachment.id}-attached`,
        kind: 'attached',
        date: attachment.createdAt,
        hydrometerName,
      });
    } else {
      entries.push({
        id: `${attachment.id}-attached`,
        kind: 'attached',
        date: attachment.startedAt,
        hydrometerName,
      });
    }
    if (attachment.endedAt !== null) {
      // Emitted before the attach entry: the journals sort newest first with a
      // stable sort, so when both serialize to the same millisecond the
      // detach still reads as the later event.
      entries.splice(startIndex, 0, {
        id: `${attachment.id}-detached`,
        kind: 'detached',
        date: attachment.endedAt,
        hydrometerName,
      });
    }
  }
  return entries;
}

export function describeHydrometerEntry(
  entry: HydrometerJournalEntry,
  formatDate: (date: string) => string,
): string {
  switch (entry.kind) {
    case 'attached':
      return `${entry.hydrometerName} attached`;
    case 'detached':
      return `${entry.hydrometerName} detached`;
    case 'backfilled':
      return `Added ${entry.hydrometerName} readings from ${formatDate(entry.readingsFrom)}`;
  }
}
